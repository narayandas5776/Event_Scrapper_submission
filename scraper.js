const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
puppeteer.use(StealthPlugin());

async function scrapeEvents(city) {
    const browser = await puppeteer.launch({ 
        headless: true, 
        args: ["--no-sandbox", "--disable-setuid-sandbox", "--start-maximized"] 
    });
    
    const page = await browser.newPage();
    try {
        // === PHASE 1: GET LIST ===
        await page.goto('https://in.bookmyshow.com/', { waitUntil: 'domcontentloaded' });
        try {
            await page.waitForSelector('input', { timeout: 3000 });
            await page.type('input', city, { delay: 100 });
            await page.keyboard.press('Enter');
            await new Promise(r => setTimeout(r, 2000));
        } catch (e) {}

        if (!page.url().includes('explore/events')) {
            await page.goto(`https://in.bookmyshow.com/explore/events/${city}`, { waitUntil: 'domcontentloaded' });
        }

        // Scroll
        await page.evaluate(async () => {
            await new Promise(resolve => {
                let total = 0;
                const timer = setInterval(() => {
                    window.scrollBy(0, 100);
                    total += 100;
                    if (total >= 3000) { clearInterval(timer); resolve(); }
                }, 100);
            });
        });

        const events = await page.evaluate((c) => {
            return Array.from(document.querySelectorAll('a'))
                .filter(l => l.href.includes('/events/') && !l.href.includes('javascript'))
                .map(l => {
                    const lines = l.innerText.trim().split('\n').filter(x => x.length > 0);
                    if (lines.length > 0 && !lines[0].includes("See All")) {
                        const meta = lines.slice(1);
                        return {
                            'Event Name': lines[0],
                            'Date': 'Fetching...',
                            'Venue': meta.find(x => x.length > 4 && !x.includes('₹') && !x.includes('onwards')) || 'See Details',
                            'City': c,
                            'Category': meta.find(x => x.includes('|')) || 'Event',
                            'URL': l.href,
                            'Status': 'Active'
                        };
                    }
                }).filter(x => x);
        }, city);

        await page.close();

        // === PHASE 2: EXTRACT DATES ===
        if (events.length > 0) {
            console.log(`🔍 Found ${events.length} events. Extracting dates...`);
            const detailPage = await browser.newPage();
            
            // Limit to first 15 for speed (Remove .slice for full run)
            const subset = events; 

            for (let i = 0; i < subset.length; i++) {
                try {
                    await detailPage.goto(subset[i].URL, { waitUntil: 'domcontentloaded', timeout: 10000 });
                    
                    const dateText = await detailPage.evaluate(() => {
                        // Regex handles: "Sat, 28 Feb" OR "Sat 28 Feb"
                        const regex = /(Mon|Tue|Wed|Thu|Fri|Sat|Sun),?\s\d{1,2}\s(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i;
                        const match = document.body.innerText.match(regex);
                        return match ? match[0] : null;
                    });

                    if (dateText) {
                        subset[i].Date = dateText;
                        console.log(`   [${i+1}/${subset.length}] 📅 ${dateText} -> ${subset[i]['Event Name'].substring(0, 20)}...`);
                    } else {
                        subset[i].Date = "Check Link";
                    }
                } catch (e) {
                    subset[i].Date = "Load Error";
                }
                // Random Delay (Safety)
                await new Promise(r => setTimeout(r, 500 + Math.random() * 1000));
            }
            await detailPage.close();
        }

        await browser.close();
        return events;

    } catch (e) {
        if (browser) await browser.close();
        return [];
    }
}
module.exports = { scrapeEvents };