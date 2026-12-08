/**
 * Reset Test Data Script (Wholesale Orchids)
 *
 * Removes all test transactional data while preserving:
 * - wholesaleProducts & products (catalog)
 * - settings, collections, combos
 * - admin & superadmin user accounts
 *
 * Usage:
 *   Dry run (preview only, no changes):
 *     npx ts-node scripts/resetTestData.ts
 *
 *   Execute deletion/reset:
 *     npx ts-node scripts/resetTestData.ts --confirm
 */

import * as admin from 'firebase-admin';
import { db, auth, collections } from '../src/config/firebase';

const IS_CONFIRMED = process.argv.includes('--confirm');
const BATCH_SIZE = 400;

async function deleteCollectionDocs(
    collectionRef: admin.firestore.CollectionReference,
    label: string
): Promise<number> {
    const snapshot = await collectionRef.get();
    if (snapshot.empty) {
        console.log(`  - ${label}: 0 documents`);
        return 0;
    }

    console.log(`  - ${label}: ${snapshot.size} documents${IS_CONFIRMED ? ' (deleting...)' : ' (would delete)'}`);
    if (!IS_CONFIRMED) return snapshot.size;

    for (let i = 0; i < snapshot.docs.length; i += BATCH_SIZE) {
        const batch = db.batch();
        const chunk = snapshot.docs.slice(i, i + BATCH_SIZE);
        chunk.forEach((doc) => batch.delete(doc.ref));
        await batch.commit();
    }

    return snapshot.size;
}

async function resetTestUsers(): Promise<{ deletedCustomers: number; resetAdmins: number }> {
    const snapshot = await collections.users.get();
    const customerDocs: admin.firestore.QueryDocumentSnapshot[] = [];
    const adminDocs: admin.firestore.QueryDocumentSnapshot[] = [];

    snapshot.docs.forEach((doc) => {
        const data = doc.data();
        const role = data.role;
        if (role === 'admin' || role === 'superadmin') {
            adminDocs.push(doc);
        } else {
            customerDocs.push(doc);
        }
    });

    console.log(
        `  - users (customers): ${customerDocs.length} documents${IS_CONFIRMED ? ' (deleting Firestore + Auth...)' : ' (would delete)'}`
    );
    console.log(
        `  - users (admin/superadmin): ${adminDocs.length} preserved${IS_CONFIRMED ? ' (clearing test order stats)' : ' (would preserve & clear order stats)'}`
    );

    if (IS_CONFIRMED) {
        // Delete test customer Firestore docs in batches
        for (let i = 0; i < customerDocs.length; i += BATCH_SIZE) {
            const batch = db.batch();
            const chunk = customerDocs.slice(i, i + BATCH_SIZE);
            chunk.forEach((doc) => batch.delete(doc.ref));
            await batch.commit();
        }

        // Delete corresponding Firebase Auth accounts for test customers
        for (const doc of customerDocs) {
            try {
                await auth.deleteUser(doc.id);
            } catch (err: any) {
                if (err?.code !== 'auth/user-not-found') {
                    console.warn(`    Warning: failed to delete Auth user ${doc.id}:`, err?.message || err);
                }
            }
        }

        // Clear any test order metrics on preserved admin/superadmin accounts
        for (let i = 0; i < adminDocs.length; i += BATCH_SIZE) {
            const batch = db.batch();
            const chunk = adminDocs.slice(i, i + BATCH_SIZE);
            chunk.forEach((doc) => {
                batch.update(doc.ref, {
                    totalOrders: admin.firestore.FieldValue.delete(),
                    totalSpent: admin.firestore.FieldValue.delete(),
                    averageOrderValue: admin.firestore.FieldValue.delete(),
                    firstOrderDate: admin.firestore.FieldValue.delete(),
                    lastOrderDate: admin.firestore.FieldValue.delete(),
                    segment: admin.firestore.FieldValue.delete(),
                });
            });
            await batch.commit();
        }
    }

    return { deletedCustomers: customerDocs.length, resetAdmins: adminDocs.length };
}

async function resetProductReservations(): Promise<number> {
    const snapshot = await collections.wholesaleProducts.get();
    const lockedOrReservedDocs = snapshot.docs.filter((doc) => {
        const data = doc.data();
        return (
            (data.reservedBundles || 0) > 0 ||
            (data.stockReserved || 0) > 0 ||
            data.isLocked === true
        );
    });

    console.log(
        `  - wholesaleProducts: ${snapshot.size} total PRESERVED (${lockedOrReservedDocs.length} locked/reserved${IS_CONFIRMED ? ' -> unlocking & resetting reservedBundles to 0' : ' -> would unlock & reset reservedBundles to 0'})`
    );

    if (IS_CONFIRMED && lockedOrReservedDocs.length > 0) {
        for (let i = 0; i < lockedOrReservedDocs.length; i += BATCH_SIZE) {
            const batch = db.batch();
            const chunk = lockedOrReservedDocs.slice(i, i + BATCH_SIZE);
            chunk.forEach((doc) =>
                batch.update(doc.ref, {
                    reservedBundles: 0,
                    stockReserved: 0,
                    isLocked: false,
                })
            );
            await batch.commit();
        }
    }

    return lockedOrReservedDocs.length;
}

async function resetCouponUsage(): Promise<number> {
    const snapshot = await collections.coupons.get();
    if (snapshot.empty) {
        console.log('  - coupons: 0 documents');
        return 0;
    }

    console.log(
        `  - coupons: ${snapshot.size} preserved${IS_CONFIRMED ? ' (resetting usageCount & userUsage)' : ' (would reset usageCount & userUsage)'}`
    );

    if (IS_CONFIRMED) {
        for (let i = 0; i < snapshot.docs.length; i += BATCH_SIZE) {
            const batch = db.batch();
            const chunk = snapshot.docs.slice(i, i + BATCH_SIZE);
            chunk.forEach((doc) =>
                batch.update(doc.ref, {
                    usageCount: 0,
                    userUsage: {},
                })
            );
            await batch.commit();
        }
    }

    return snapshot.size;
}

async function main() {
    console.log('\n======================================================');
    console.log(
        IS_CONFIRMED
            ? '  WHOLESALE ORCHIDS - EXECUTING TEST DATA RESET'
            : '  WHOLESALE ORCHIDS - DRY RUN (NO CHANGES MADE)'
    );
    console.log('======================================================\n');

    await deleteCollectionDocs(collections.wholesaleOrders, 'wholesaleOrders');
    await deleteCollectionDocs(collections.orders, 'orders');
    await deleteCollectionDocs(collections.analytics, 'analytics (dashboard cache)');
    await deleteCollectionDocs(db.collection('counters'), 'counters (invoice sequence)');
    await deleteCollectionDocs(db.collection('creditNotes'), 'creditNotes');
    await resetTestUsers();
    await resetCouponUsage();
    await resetProductReservations();

    console.log('\n------------------------------------------------------');
    if (!IS_CONFIRMED) {
        console.log('Dry run complete. No data was modified.');
        console.log('To apply these changes, run:');
        console.log('  npx ts-node scripts/resetTestData.ts --confirm');
    } else {
        console.log('✅ Test data reset complete! Products, settings, and admin accounts were preserved.');
        console.log('   Reload your Admin Dashboard to verify ₹0 revenue & 0 orders.');
    }
    console.log('------------------------------------------------------\n');
    process.exit(0);
}

main().catch((err) => {
    console.error('❌ Reset script failed:', err);
    process.exit(1);
});
