const bcrypt = require('bcrypt');

async function main() {
    const hashAndi = await bcrypt.hash('andi123', 10);
    const hashBudi = await bcrypt.hash('budi123', 10);
    console.log('andi:', hashAndi);
    console.log('budi:', hashBudi);
    process.exit(0);
}

main();