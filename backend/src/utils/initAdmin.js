import { User } from '../models/index.js';
import bcrypt from 'bcryptjs';

export const initializeAdmin = async () => {
  try {
    // Check if admin email is provided in environment variables
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminFullName = process.env.ADMIN_FULLNAME || 'Admin User';

    if (!adminEmail || !adminPassword) {
      console.log('Admin credentials not provided in environment variables. Skipping admin initialization.');
      return;
    }

    // Check if admin user already exists
    const existingAdmin = await User.findOne({
      where: { email: adminEmail }
    });

    if (existingAdmin) {
      console.log(`Admin user with email ${adminEmail} already exists. Updating password...`);
      // Update the existing admin's password to ensure it matches what's in the environment variables
      existingAdmin.password = adminPassword; // The beforeUpdate hook will hash it
      await existingAdmin.save();
      console.log(`Admin user password updated successfully for: ${adminEmail}`);
      return existingAdmin;
    }

    // Create admin user - password will be hashed by the beforeCreate hook
    const adminUser = await User.create({
      email: adminEmail,
      password: adminPassword,
      fullName: adminFullName,
      role: 'admin',
      subscriptionStatus: 'paying'
    });

    console.log(`Admin user created successfully with email: ${adminEmail}`);
    return adminUser;
  } catch (error) {
    console.error('Error initializing admin user:', error);
    throw error;
  }
};
