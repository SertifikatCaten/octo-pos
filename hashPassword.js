const bcrypt = require('bcrypt');
const pool = require('./src/config/database');

async function updatePassword(username, plainPassword) {
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(plainPassword, saltRounds);

    await pool.query(
        `UPDATE users SET password_hash = $1 WHERE username = $2`,
        [hashedPassword, username]
    );
    console.log(`Password untuk ${username} berhasil diupdate.`);
}

async function main() {
    try {
        await updatePassword('andi', 'andi123');   // password untuk andi
        await updatePassword('budi', 'budi123');   // password untuk budi
        console.log('Semua password sudah aman.');
        process.exit(0);
    } catch (err) {
        console.error('Gagal update password:', err);
        process.exit(1);
    }
}

main();