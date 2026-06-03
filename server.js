const express = require('express');
const { chromium } = require('playwright');
const app = express();

app.get('/scrape', async (req, res) => {
  const query = req.query.q || 'nike';
  const country = req.query.country || 'MA';
  
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  try {
    await page.goto(`https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${country}&q=${query}`, 
      { waitUntil: 'networkidle', timeout: 30000 });
    
    await page.waitForTimeout(4000);

    const ads = await page.evaluate(() => {
      const results = [];
      document.querySelectorAll('div[class*="xh8yej3"]').forEach((ad, i) => {
        if (i > 19) return;
        results.push({
          text: ad.innerText.substring(0, 300),
          links: [...ad.querySelectorAll('a')].map(a => a.href).filter(h => h.startsWith('http'))
        });
      });
      return results;
    });

    res.json({ success: true, count: ads.length, ads });
  } catch (e) {
    res.json({ success: false, error: e.message });
  } finally {
    await browser.close();
  }
});

app.listen(3000, () => console.log('API running on port 3000'));
