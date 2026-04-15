import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import readline from 'readline';
import connectDB from '../src/config/db.js';
import Staff from '../src/models/staff.model.js';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const ask = (question) =>
  new Promise((resolve) => rl.question(question, resolve));

const createSuperadmin = async () => {
  try {
    await connectDB();

    console.log('\n=============================');
    console.log('   Superadmin Create Script  ');
    console.log('=============================\n');

    // Check karo ki superadmin already exist karta hai
    const existing = await Staff.findOne({ role: 'superadmin' });
    if (existing) {
      console.log(`⚠️  Superadmin already exists: ${existing.email}`);
      const overwrite = await ask('Phir bhi naya banao? (yes/no): ');
      if (overwrite.trim().toLowerCase() !== 'yes') {
        console.log('❌ Cancelled.');
        process.exit(0);
      }
    }

    const name     = await ask('Name     : ');
    const email    = await ask('Email    : ');
    const password = await ask('Password : ');

    if (!name || !email || !password) {
      console.log('❌ Saare fields required hain.');
      process.exit(1);
    }

    // Email already exist karta hai?
    const emailExists = await Staff.findOne({ email: email.trim().toLowerCase() });
    if (emailExists) {
      console.log(`❌ Ye email already registered hai: ${email}`);
      process.exit(1);
    }

    const hashedPassword = await bcrypt.hash(password.trim(), 10);

    const superadmin = await Staff.create({
      name:     name.trim(),
      email:    email.trim().toLowerCase(),
      password: hashedPassword,
      role:     'superadmin',
    });

    console.log('\n✅ Superadmin successfully created!');
    console.log('----------------------------');
    console.log(`Name  : ${superadmin.name}`);
    console.log(`Email : ${superadmin.email}`);
    console.log(`Role  : ${superadmin.role}`);
    console.log('----------------------------\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    rl.close();
    mongoose.connection.close();
  }
};

createSuperadmin();
