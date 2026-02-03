const { scrapeEvents } = require('./scraper');
const { saveToExcel } = require('./excelManager');
const cron = require('node-cron');
const readline = require('readline');

async function run(city = 'Jaipur') {
    console.log(`\n🚀 Starting Scraper for: ${city}...`);
    const events = await scrapeEvents(city);
    if (events.length) {
        saveToExcel(events);
        console.log(`✅ Success! Saved ${events.length} events for ${city}.`);
    } else {
        console.log('⚠️ No events found. Check city name.');
    }
}

// Check command line arguments
const args = process.argv.slice(2);
const isCron = args.includes('--cron');
// Find a city argument (anything that isn't --cron)
const cityArg = args.find(arg => arg !== '--cron');

if (isCron) {
    console.log('⏰ Cron mode active (08:00 AM daily).');
    cron.schedule('0 8 * * *', () => run('Jaipur'));
    run('Jaipur'); // Run once on startup
} 
else if (cityArg) {
    // MODE: Direct Command (e.g., "node index.js Mumbai")
    run(cityArg).then(() => process.exit(0));
} 
else {
    // MODE: Interactive (Ask user)
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question('👉 Enter City (e.g., Jaipur): ', async (city) => {
        await run(city || 'Jaipur');
        rl.close();
        process.exit(0);
    });
}