const express = require('express');
const puppeteer = require('puppeteer');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());

app.get('/', (req, res) => {
    res.send('HTML to Figma Plugin Backend is Running!');
});

app.post('/api/import', async (req, res) => {
    const { url } = req.body;

    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    console.log(`Importing URL: ${url}`);

    // Load the serializer script (read on every request for hot-reloading)
    const serializerScript = fs.readFileSync(path.join(__dirname, 'serializer.js'), 'utf8');

    let browser;
    try {
        browser = await puppeteer.launch({
            headless: 'new',
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });
        const page = await browser.newPage();

        // Set a reasonable viewport
        await page.setViewport({ width: 1440, height: 900 });

        await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });

        // Inject the serializer script and execute it
        const result = await page.evaluate((script) => {
            eval(script);
            return window.serializeDom(document.body);
        }, serializerScript);

        res.json(result);

    } catch (error) {
        console.error('Error importing URL:', error);
        res.status(500).json({ error: 'Failed to import URL', details: error.message });
    } finally {
        if (browser) {
            await browser.close();
        }
    }
});

app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
});
