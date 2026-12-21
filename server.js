
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const BASE_URL = 'https://elitedatagh.com/api/v1';

function supplierHeaders() {
  const token = process.env.ELITEDATAGH_API_TOKEN;

  if (!token) {
    throw new Error('Supplier API token is not configured on the server.');
  }

  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
}

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'FAST DATA GH backend'
  });
});

app.get('/api/supplier/balance', async (_req, res) => {
  try {
    const response = await fetch(`${BASE_URL}/balance`, {
      method: 'GET',
      headers: supplierHeaders()
    });

    const data = await response.json();
    res.status(response.status).json(data);

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});
app.get('/api/bundles', async (_req, res) => {
  try {
    const response = await fetch(`${BASE_URL}/bundles`, {
      method: 'GET',
      headers: supplierHeaders()
    });

    const responseText = await response.text();

    let data;

    try {
      data = JSON.parse(responseText);
    } catch {
      return res.status(502).json({
        success: false,
        message: 'EliteDataGh returned a non-JSON response.',
        supplierStatus: response.status,
        supplierResponse: responseText.slice(0, 300)
      });
    }

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        message: 'Supplier request failed.',
        supplierStatus: response.status,
        supplierResponse: data
      });
    }

    const sellingPrices = {
      '1GB': 5.80,
      '2GB': 11.50,
      '3GB': 16.50,
      '4GB': 22.00,
      '5GB': 27.00,
      '6GB': 32.00,
      '8GB': 42.00,
      '10GB': 53.00,
      '15GB': 80.00,
      '20GB': 105.00
    };

    const bundles = (data.bundles || [])
      .filter(bundle =>
        bundle.network === 'MTN' &&
        Object.hasOwn(sellingPrices, bundle.size)
      )
      .map(bundle => ({
        bundleId: bundle.bundleId,
        network: bundle.network,
        size: bundle.size,
        price: sellingPrices[bundle.size],
        supplierPrice: bundle.price,
        profit: Number(
          (sellingPrices[bundle.size] - bundle.price).toFixed(2)
        )
      }));

    return res.json({
      success: true,
      bundles
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Purchases remain disabled until payment verification is ready.
app.post('/api/orders', (_req, res) => {
  res.status(501).json({
    success: false,
    message: 'Purchases are not enabled yet.'
  });
});

app.listen(PORT, () => {
  console.log(`FAST DATA GH backend listening on port ${PORT}`);
});
