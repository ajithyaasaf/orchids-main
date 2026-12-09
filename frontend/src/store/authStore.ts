import { create } from 'zustand';
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    User as FirebaseUser,
} from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, getDoc, runTransaction } from 'firebase/firestore';
import { SavedAddress, Address, AddressError } from '@orchids/shared';
import {
    validateAddress,
    sanitizeAddress,
    isDuplicateAddress,
} from '../lib/addressUtils';
import {
    logAddressAdded,
    logAddressUpdated,
    logAddressDeleted,
    logDefaultAddressSet,
    logDataExported,
    logAddressOperationFailed,
} from '../lib/addressLogger';

interface AppUser {
    uid: string;
    email: string | null;
    role: 'superadmin' | 'admin' | 'staff' | 'customer';
    name: string | null;
    addresses: SavedAddress[]; // Saved addresses
}

interface AuthStore {
    user: AppUser | null;
    loading: boolean;
    initialized: boolean;
    signIn: (email: string, password: string) => Promise<AppUser>;
    signUp: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    initialize: () => () => void;

    // Address management methods
    addAddress: (address: Address, label: string) => Promise<void>;
    updateAddress: (addressId: string, updates: Partial<Address>, label?: string) => Promise<void>;
    deleteAddress: (addressId: string) => Promise<void>;
    setDefaultAddress: (addressId: string) => Promise<void>;
    updateAddressUsage: (addressId: string) => Promise<void>;
    exportUserData: () => void;
}

async function resolveAppUser(firebaseUser: FirebaseUser): Promise<AppUser> {
    let role: AppUser['role'] = 'customer';
    let name: string | null = firebaseUser.displayName || firebaseUser.email;
    let addresses: SavedAddress[] = [];

    // 1. Check Firebase Auth custom claims first (fast, cannot be blocked by Firestore rules)
    try {
        const tokenResult = await firebaseUser.getIdTokenResult();
        const claimRole = tokenResult.claims?.role as AppUser['role'] | undefined;
        if (claimRole === 'superadmin' || claimRole === 'admin' || claimRole === 'staff' || claimRole === 'customer') {
            role = claimRole;
        }
    } catch (error) {
        console.warn('Error reading custom claims:', error);
    }

    // 2. Fetch Firestore user document (source of truth for profile, addresses, and role)
    try {
        const ref = doc(db, 'users', firebaseUser.uid);
        const snap = await getDoc(ref);

        if (snap.exists()) {
            const data = snap.data();
            role = data.role ?? role;
            name = data.name ?? name;
            addresses = data.addresses || [];
        }
    } catch (error) {
        console.error('Error fetching user profile from Firestore:', error);
    }

    return {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        role,
        name,
        addresses,
    };
}

export const useAuthStore = create<AuthStore>((set) => ({
    user: null,
    loading: true,
    initialized: false,

    signIn: async (email, password) => {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        // Force refresh ensures we get a fresh token with correct auth_time and latest custom claims
        const idToken = await userCredential.user.getIdToken(true);
        const response = await fetch('/api/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken }),
        });

        if (!response.ok) {
            let errorMsg = 'Sign-in succeeded but session creation failed. Please try again.';
            try {
                const data = await response.json();
                if (data.error) errorMsg = data.error;
            } catch (e) {
                // ignore
            }
            throw new Error(errorMsg);
        }

        // Resolve full user (including role) before returning so login redirect never races
        const appUser = await resolveAppUser(userCredential.user);
        set({ user: appUser, loading: false, initialized: true });
        return appUser;
    },

    signUp: async (email, password) => {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const idToken = await userCredential.user.getIdToken();
        const response = await fetch('/api/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken }),
        });
        if (!response.ok) {
            let errorMsg = 'Sign-up succeeded but session creation failed. Please try logging in.';
            try {
                const data = await response.json();
                if (data.error) errorMsg = data.error;
            } catch (e) {
                // ignore
            }
            throw new Error(errorMsg);
        }
    },

    logout: async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        await signOut(auth);
        set({ user: null });
    },

    initialize: () => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (!firebaseUser) {
                set({ user: null, loading: false, initialized: true });
                return;
            }

            const user = await resolveAppUser(firebaseUser);
            set({ user, loading: false, initialized: true });
        });

        return unsubscribe;
    },

    // ============================================================================
    // ADDRESS MANAGEMENT METHODS
    // ============================================================================

    /**
     * Add a new address with Firestore transaction
     * Implements optimistic UI updates with rollback on error
     */
    addAddress: async (address: Address, label: string = 'Home') => {
        const { user } = useAuthStore.getState();
        if (!user) throw new Error('Not authenticated');

        // Client-side validation
        const validationError = validateAddress(address);
        if (validationError) {
            throw validationError;
        }

        // Sanitize input
        const sanitized = sanitizeAddress(address);

        // Check for duplicates
        const duplicate = isDuplicateAddress(sanitized, user.addresses);
        if (duplicate) {
            const error: AddressError = {
                type: 'DUPLICATE_ADDRESS',
                message: `This address is similar to "${duplicate.label}". Please use a different address.`,
            };
            throw error;
        }

        // Check limit
        if (user.addresses.length >= 10) {
            const error: AddressError = {
                type: 'MAX_ADDRESSES_REACHED',
                message: 'Maximum 10 addresses allowed. Please delete an address to add a new one.',
            };
            throw error;
        }

        // Create new address
        const newAddress: SavedAddress = {
            ...sanitized,
            id: crypto.randomUUID(),
            label: label.trim() || 'Home',
            isDefault: user.addresses.length === 0, // First address is default
            createdAt: new Date(),
        };

        // Optimistic update
        const prevAddresses = user.addresses;
        set((state) => ({
            user: state.user ? {
                ...state.user,
                addresses: [...prevAddresses, newAddress],
            } : null,
        }));

        try {
            // Firestore transaction (CRITICAL for race condition safety)
            const userRef = doc(db, 'users', user.uid);
            await runTransaction(db, async (transaction) => {
                const userDoc = await transaction.get(userRef);

                if (!userDoc.exists()) {
                    throw new Error('User document not found');
                }

                const currentAddresses = userDoc.data()?.addresses || [];

                // Re-check limit (might have changed in parallel operation)
                if (currentAddresses.length >= 10) {
                    throw new Error('MAX_ADDRESSES_REACHED');
                }

                transaction.update(userRef, {
                    addresses: [...currentAddresses, newAddress],
                    lastActiveAt: new Date(),
                });
            });

            // Audit log
            logAddressAdded(user.uid, newAddress.id, newAddress.label);
        } catch (error: any) {
            // Rollback optimistic update
            set((state) => ({
                user: state.user ? {
                    ...state.user,
                    addresses: prevAddresses,
                } : null,
            }));

            // Log failure
            logAddressOperationFailed(user.uid, 'ADD', error.message);

            // Re-throw for UI error handling
            if (error.message === 'MAX_ADDRESSES_REACHED') {
                const addressError: AddressError = {
                    type: 'MAX_ADDRESSES_REACHED',
                    message: 'Address limit reached. Please refresh and try again.',
                };
                throw addressError;
            }
            throw error;
        }
    },

    /**
     * Update an existing address with transaction safety
     */
    updateAddress: async (addressId: string, updates: Partial<Address>, label?: string) => {
        const { user } = useAuthStore.getState();
        if (!user) throw new Error('Not authenticated');

        const addressIndex = user.addresses.findIndex((a) => a.id === addressId);
        if (addressIndex === -1) {
            throw new Error('Address not found');
        }

        const currentAddress = user.addresses[addressIndex];
        const updatedAddress: SavedAddress = {
            ...currentAddress,
            ...sanitizeAddress({ ...currentAddress, ...updates }),
            label: label || currentAddress.label,
        };

        // Validate
        const validationError = validateAddress(updatedAddress);
        if (validationError) {
            throw validationError;
        }

        // Optimistic update
        const prevAddresses = user.addresses;
        const newAddresses = [...user.addresses];
        newAddresses[addressIndex] = updatedAddress;

        set((state) => ({
            user: state.user ? {
                ...state.user,
                addresses: newAddresses,
            } : null,
        }));

        try {
            const userRef = doc(db, 'users', user.uid);
            await runTransaction(db, async (transaction) => {
                transaction.update(userRef, {
                    addresses: newAddresses,
                    lastActiveAt: new Date(),
                });
            });

            logAddressUpdated(user.uid, addressId, updatedAddress.label);
        } catch (error: any) {
            // Rollback
            set((state) => ({
                user: state.user ? {
                    ...state.user,
                    addresses: prevAddresses,
                } : null,
            }));

            logAddressOperationFailed(user.uid, 'UPDATE', error.message, addressId);
            throw error;
        }
    },

    /**
     * Delete an address with auto-default logic
     */
    deleteAddress: async (addressId: string) => {
        const { user } = useAuthStore.getState();
        if (!user) throw new Error('Not authenticated');

        const addressToDelete = user.addresses.find((a) => a.id === addressId);
        if (!addressToDelete) {
            throw new Error('Address not found');
        }

        // Optimistic update
        const prevAddresses = user.addresses;
        let newAddresses = user.addresses.filter((a) => a.id !== addressId);

        // Auto-set new default if deleted address was default
        if (addressToDelete.isDefault && newAddresses.length > 0) {
            newAddresses[0] = { ...newAddresses[0], isDefault: true };
        }

        set((state) => ({
            user: state.user ? {
                ...state.user,
                addresses: newAddresses,
            } : null,
        }));

        try {
            const userRef = doc(db, 'users', user.uid);
            await runTransaction(db, async (transaction) => {
                transaction.update(userRef, {
                    addresses: newAddresses,
                    lastActiveAt: new Date(),
                });
            });

            logAddressDeleted(user.uid, addressId, addressToDelete.label);
        } catch (error: any) {
            // Rollback
            set((state) => ({
                user: state.user ? {
                    ...state.user,
                    addresses: prevAddresses,
                } : null,
            }));

            logAddressOperationFailed(user.uid, 'DELETE', error.message, addressId);
            throw error;
        }
    },

    /**
     * Set an address as default
     */
    setDefaultAddress: async (addressId: string) => {
        const { user } = useAuthStore.getState();
        if (!user) throw new Error('Not authenticated');

        const address = user.addresses.find((a) => a.id === addressId);
        if (!address) {
            throw new Error('Address not found');
        }

        // Optimistic update
        const prevAddresses = user.addresses;
        const newAddresses = user.addresses.map((a) => ({
            ...a,
            isDefault: a.id === addressId,
        }));

        set((state) => ({
            user: state.user ? {
                ...state.user,
                addresses: newAddresses,
            } : null,
        }));

        try {
            const userRef = doc(db, 'users', user.uid);
            await runTransaction(db, async (transaction) => {
                transaction.update(userRef, {
                    addresses: newAddresses,
                    lastActiveAt: new Date(),
                });
            });

            logDefaultAddressSet(user.uid, addressId, address.label);
        } catch (error: any) {
            // Rollback
            set((state) => ({
                user: state.user ? {
                    ...state.user,
                    addresses: prevAddresses,
                } : null,
            }));

            logAddressOperationFailed(user.uid, 'SET_DEFAULT', error.message, addressId);
            throw error;
        }
    },

    /**
     * Update lastUsedAt timestamp when address is used in order
     */
    updateAddressUsage: async (addressId: string) => {
        const { user } = useAuthStore.getState();
        if (!user) throw new Error('Not authenticated');

        const addressIndex = user.addresses.findIndex((a) => a.id === addressId);
        if (addressIndex === -1) return; // Silently fail if address not found

        const newAddresses = [...user.addresses];
        newAddresses[addressIndex] = {
            ...newAddresses[addressIndex],
            lastUsedAt: new Date(),
        };

        // Update without optimistic UI (background operation)
        try {
            const userRef = doc(db, 'users', user.uid);
            await runTransaction(db, async (transaction) => {
                transaction.update(userRef, {
                    addresses: newAddresses,
                });
            });

            // Update local state after success
            set((state) => ({
                user: state.user ? {
                    ...state.user,
                    addresses: newAddresses,
                } : null,
            }));
        } catch (error) {
            // Silently fail - this is not critical
            console.error('Failed to update address usage:', error);
        }
    },

    /**
     * Export user data for GDPR compliance
     */
    exportUserData: () => {
        const { user } = useAuthStore.getState();
        if (!user) throw new Error('Not authenticated');

        const exportData = {
            uid: user.uid,
            email: user.email,
            name: user.name,
            role: user.role,
            addresses: user.addresses,
            exportedAt: new Date().toISOString(),
        };

        // Create downloadable JSON file
        const blob = new Blob([JSON.stringify(exportData, null, 2)], {
            type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `wholesale-orchids-data-${user.uid}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        logDataExported(user.uid);
    },
}));
