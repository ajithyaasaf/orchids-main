/**
 * List or Create/Update Role Accounts (superadmin, admin, staff)
 *
 * Usage:
 *   List existing staff/admin/superadmin accounts:
 *     npx ts-node scripts/manageRoles.ts list
 *
 *   Create or update an account with a specific role & password:
 *     npx ts-node scripts/manageRoles.ts set <email> <password> <superadmin|admin|staff> [name]
 */

import { db, auth, collections } from '../src/config/firebase';
import type { UserRole } from '@orchids/shared';

const VALID_ROLES: UserRole[] = ['superadmin', 'admin', 'staff'];

async function listPrivilegedUsers() {
    const snapshot = await collections.users
        .where('role', 'in', VALID_ROLES)
        .get();

    console.log('\n=== Existing Privileged Accounts ===');
    if (snapshot.empty) {
        console.log('No superadmin, admin, or staff accounts found in Firestore.');
        return;
    }

    snapshot.docs.forEach((doc) => {
        const data = doc.data();
        console.log(`- [${data.role}] ${data.email} (uid: ${doc.id}, name: ${data.name || '-'})`);
    });
    console.log('====================================\n');
}

async function upsertRoleUser(email: string, password: string, role: UserRole, name?: string) {
    if (!VALID_ROLES.includes(role)) {
        throw new Error(`Invalid role "${role}". Must be one of: ${VALID_ROLES.join(', ')}`);
    }
    if (!password || password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
    }

    let userRecord;
    try {
        userRecord = await auth.getUserByEmail(email);
        await auth.updateUser(userRecord.uid, {
            password,
            ...(name ? { displayName: name } : {}),
        });
        console.log(`Updated existing Auth user: ${email} (${userRecord.uid})`);
    } catch (err: any) {
        if (err?.code === 'auth/user-not-found') {
            userRecord = await auth.createUser({
                email,
                password,
                displayName: name || email.split('@')[0],
            });
            console.log(`Created new Auth user: ${email} (${userRecord.uid})`);
        } else {
            throw err;
        }
    }

    // Sync Firebase Auth custom claims
    await auth.setCustomUserClaims(userRecord.uid, { role });

    // Sync Firestore user document
    const userRef = collections.users.doc(userRecord.uid);
    const existingDoc = await userRef.get();
    await userRef.set(
        {
            uid: userRecord.uid,
            email,
            name: name || existingDoc.data()?.name || email.split('@')[0],
            role,
            addresses: existingDoc.data()?.addresses || [],
            createdAt: existingDoc.data()?.createdAt || new Date(),
            updatedAt: new Date(),
        },
        { merge: true }
    );

    console.log(`✅ Account ready -> Email: ${email} | Role: ${role}\n`);
}

async function main() {
    const [, , command, email, password, role, name] = process.argv;

    if (!command || command === 'list') {
        await listPrivilegedUsers();
        process.exit(0);
    }

    if (command === 'set') {
        if (!email || !password || !role) {
            console.error('Usage: npx ts-node scripts/manageRoles.ts set <email> <password> <superadmin|admin|staff> [name]');
            process.exit(1);
        }
        await upsertRoleUser(email, password, role as UserRole, name);
        process.exit(0);
    }

    console.error('Unknown command. Use "list" or "set".');
    process.exit(1);
}

main().catch((err) => {
    console.error('❌ Error:', err?.message || err);
    process.exit(1);
});
