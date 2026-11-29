import bcrypt from 'bcryptjs';
import {
  connectMongo,
  disconnectMongo,
  loadBackendEnv,
} from '../../../server/db/connectMongo.ts';
import { store } from '../../../server/db/store.ts';
import { UserModel } from '../../../server/models/schemas.ts';
import { isValidEmail } from '../../../server/utils/validation.ts';

async function createSuperAdmin() {
  loadBackendEnv();

  const name = process.env.SUPER_ADMIN_NAME?.trim() || '';
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase() || '';
  const password = process.env.SUPER_ADMIN_PASSWORD || '';
  const mongoUri = process.env.MONGODB_URI?.trim() || '';

  if (!name || name.length < 2) {
    console.error('[Seed Error] SUPER_ADMIN_NAME environment variable is missing or too short.');
    process.exit(1);
  }
  if (!email || !isValidEmail(email)) {
    console.error('[Seed Error] SUPER_ADMIN_EMAIL environment variable is missing or invalid.');
    process.exit(1);
  }
  if (!password || password.length < 8) {
    console.error(
      '[Seed Error] SUPER_ADMIN_PASSWORD must be provided via environment variables and be at least 8 characters.'
    );
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  if (mongoUri) {
    const conn = await connectMongo();
    if (!conn.connected) {
      console.error('[Seed Error] Unable to connect to MongoDB:', conn.reason || 'Unknown error');
      process.exit(1);
    }

    try {
      const existingSuperAdmin = await UserModel.findOne({ role: 'super_admin' }).lean();
      if (existingSuperAdmin) {
        console.log(
          `[Seed] Super Admin already exists (${existingSuperAdmin.email}). Existing account and password were not modified.`
        );
        await disconnectMongo();
        process.exit(0);
      }

      const existingEmail = await UserModel.findOne({ email }).lean();
      if (existingEmail) {
        console.error(
          `[Seed Error] An account with email ${email} already exists with role "${existingEmail.role}". Refusing to overwrite.`
        );
        await disconnectMongo();
        process.exit(1);
      }

      await UserModel.create({
        name,
        email,
        passwordHash,
        role: 'super_admin',
        status: 'active',
        verified: true,
        isSample: false,
        preferences: {
          emailNotifications: true,
          applicationUpdates: true,
          jobRecommendations: false,
          profileVisible: false,
        },
      });

      console.log(`[Seed] Super Admin account created in MongoDB (${conn.dbName}) for ${email}.`);
      await disconnectMongo();
      process.exit(0);
    } catch (err) {
      console.error(
        '[Seed Error] MongoDB operation failed:',
        err instanceof Error ? err.message : err
      );
      await disconnectMongo();
      process.exit(1);
    }
  } else {
    await store.init();
    const existingSuperAdmin = await store.getSuperAdminUser();
    if (existingSuperAdmin) {
      console.log(
        `[Seed] Super Admin already exists (${existingSuperAdmin.email}). Existing account and password were not modified.`
      );
      process.exit(0);
    }

    const existingEmail = await store.getUserByEmail(email);
    if (existingEmail) {
      console.error(
        `[Seed Error] An account with email ${email} already exists with role "${existingEmail.role}". Refusing to overwrite.`
      );
      process.exit(1);
    }

    await store.createUser({
      id: store.newId('usr_sadmin'),
      name,
      email,
      passwordHash,
      role: 'super_admin',
      status: 'active',
      verified: true,
      isSample: false,
      preferences: {
        emailNotifications: true,
        applicationUpdates: true,
        jobRecommendations: false,
        profileVisible: false,
      },
      createdAt: new Date().toISOString(),
    });

    console.log(`[Seed] Super Admin account created in local persistent store for ${email}.`);
    process.exit(0);
  }
}

createSuperAdmin().catch((err) => {
  console.error('[Seed Fatal Error]', err);
  process.exit(1);
});
