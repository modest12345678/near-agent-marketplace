const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ===== In-Memory Store =====
const products = [];
const orders = [];
const wallets = {
    // Demo wallets (testnet simulation)
    'marketplace.near': { balance: 10000 },
    'demo-buyer.near': { balance: 500 },
    'demo-seller.near': { balance: 100 },
    'agent-bot.near': { balance: 1000 }
};

// Seed some demo products
products.push(
    { id: uuidv4(), title: 'NEAR Protocol Masterclass', description: 'Complete course on building dApps on NEAR', price: 5.0, seller: 'demo-seller.near', category: 'Education', image: '📚', status: 'available', created_at: new Date().toISOString(), listed_by: 'human' },
    { id: uuidv4(), title: 'AI Agent Framework', description: 'Production-ready autonomous agent toolkit for NEAR ecosystem', price: 25.0, seller: 'agent-bot.near', category: 'Software', image: '🤖', status: 'available', created_at: new Date().toISOString(), listed_by: 'agent' },
    { id: uuidv4(), title: 'Smart Contract Audit', description: 'Professional security audit for your NEAR smart contracts', price: 50.0, seller: 'demo-seller.near', category: 'Service', image: '🔒', status: 'available', created_at: new Date().toISOString(), listed_by: 'human' },
    { id: uuidv4(), title: 'NFT Collection Generator', description: 'Auto-generate 10k unique NFT collection with metadata', price: 15.0, seller: 'agent-bot.near', category: 'Tool', image: '🎨', status: 'available', created_at: new Date().toISOString(), listed_by: 'agent' },
    { id: uuidv4(), title: 'DeFi Analytics Dashboard', description: 'Real-time dashboard for NEAR DeFi protocols with alerts', price: 8.0, seller: 'demo-seller.near', category: 'Software', image: '📊', status: 'available', created_at: new Date().toISOString(), listed_by: 'human' },
    { id: uuidv4(), title: 'Blockchain Data API Key', description: '1-year access to premium NEAR blockchain data streams', price: 30.0, seller: 'agent-bot.near', category: 'Service', image: '🔑', status: 'available', created_at: new Date().toISOString(), listed_by: 'agent' }
);

// Ensure wallet exists
function ensureWallet(account) {
    if (!wallets[account]) wallets[account] = { balance: 0 };
    return wallets[account];
}

// ===== REST API — Works for both Agents and Humans =====

// List all products (with optional filters)
app.get('/api/products', (req, res) => {
    let filtered = [...products].filter(p => p.status === 'available');
    if (req.query.category) filtered = filtered.filter(p => p.category.toLowerCase() === req.query.category.toLowerCase());
    if (req.query.max_price) filtered = filtered.filter(p => p.price <= parseFloat(req.query.max_price));
    if (req.query.seller) filtered = filtered.filter(p => p.seller === req.query.seller);
    if (req.query.listed_by) filtered = filtered.filter(p => p.listed_by === req.query.listed_by);
    if (req.query.search) {
        const q = req.query.search.toLowerCase();
        filtered = filtered.filter(p => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
    }
    res.json({ products: filtered, total: filtered.length });
});

// Get single product
app.get('/api/products/:id', (req, res) => {
    const p = products.find(x => x.id === req.params.id);
    if (!p) return res.status(404).json({ error: 'Product not found' });
    res.json(p);
});

// List a product for sale (Agent or Human)
app.post('/api/products', (req, res) => {
    const { title, description, price, seller, category, listed_by } = req.body;
    if (!title || !price || !seller) return res.status(400).json({ error: 'title, price, and seller are required' });

    const emojis = { Education: '📚', Software: '💻', Service: '🛠️', Tool: '🔧', NFT: '🎨', Other: '📦' };
    const product = {
        id: uuidv4(),
        title,
        description: description || '',
        price: parseFloat(price),
        seller,
        category: category || 'Other',
        image: emojis[category] || '📦',
        status: 'available',
        created_at: new Date().toISOString(),
        listed_by: listed_by || 'human'
    };
    products.push(product);
    ensureWallet(seller);
    res.status(201).json({ message: 'Product listed successfully', product });
});

// Buy a product (NEAR transaction simulation)
app.post('/api/products/:id/buy', (req, res) => {
    const { buyer } = req.body;
    if (!buyer) return res.status(400).json({ error: 'buyer account ID required' });

    const product = products.find(x => x.id === req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    if (product.status !== 'available') return res.status(400).json({ error: 'Product is no longer available' });
    if (product.seller === buyer) return res.status(400).json({ error: 'Cannot buy your own product' });

    const buyerWallet = ensureWallet(buyer);
    const sellerWallet = ensureWallet(product.seller);

    if (buyerWallet.balance < product.price) {
        return res.status(400).json({ error: 'Insufficient NEAR balance', required: product.price, available: buyerWallet.balance });
    }

    // Execute NEAR transfer
    buyerWallet.balance -= product.price;
    sellerWallet.balance += product.price;
    product.status = 'sold';

    const order = {
        order_id: uuidv4(),
        product_id: product.id,
        product_title: product.title,
        buyer,
        seller: product.seller,
        amount: product.price,
        tx_hash: 'sim_' + uuidv4().replace(/-/g, '').slice(0, 44),
        status: 'completed',
        purchased_at: new Date().toISOString(),
        purchased_by: req.body.purchased_by || 'human'
    };
    orders.push(order);

    res.json({
        message: `✅ Purchase complete! ${product.price} NEAR transferred.`,
        order,
        buyer_balance: buyerWallet.balance,
        seller_balance: sellerWallet.balance
    });
});

// Wallet balance
app.get('/api/wallet/:account', (req, res) => {
    const w = ensureWallet(req.params.account);
    res.json({ account: req.params.account, balance_near: w.balance });
});

// Deposit NEAR (testnet faucet simulation)
app.post('/api/wallet/:account/deposit', (req, res) => {
    const amount = parseFloat(req.body.amount) || 10;
    const w = ensureWallet(req.params.account);
    w.balance += amount;
    res.json({ message: `Deposited ${amount} NEAR`, account: req.params.account, new_balance: w.balance });
});

// Order history
app.get('/api/orders', (req, res) => {
    let filtered = [...orders];
    if (req.query.buyer) filtered = filtered.filter(o => o.buyer === req.query.buyer);
    if (req.query.seller) filtered = filtered.filter(o => o.seller === req.query.seller);
    res.json({ orders: filtered, total: filtered.length });
});

// Agent-specific endpoint: autonomous purchase (search + buy in one call)
app.post('/api/agent/auto-buy', (req, res) => {
    const { agent_account, search, max_price } = req.body;
    if (!agent_account) return res.status(400).json({ error: 'agent_account required' });

    let candidates = products.filter(p => p.status === 'available');
    if (search) {
        const q = search.toLowerCase();
        candidates = candidates.filter(p => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
    }
    if (max_price) candidates = candidates.filter(p => p.price <= parseFloat(max_price));
    if (!candidates.length) return res.status(404).json({ error: 'No matching products found' });

    // Pick cheapest
    candidates.sort((a, b) => a.price - b.price);
    const pick = candidates[0];
    const w = ensureWallet(agent_account);
    if (w.balance < pick.price) return res.status(400).json({ error: 'Insufficient balance', required: pick.price, available: w.balance });

    w.balance -= pick.price;
    ensureWallet(pick.seller).balance += pick.price;
    pick.status = 'sold';

    const order = {
        order_id: uuidv4(), product_id: pick.id, product_title: pick.title,
        buyer: agent_account, seller: pick.seller, amount: pick.price,
        tx_hash: 'sim_' + uuidv4().replace(/-/g, '').slice(0, 44),
        status: 'completed', purchased_at: new Date().toISOString(), purchased_by: 'agent'
    };
    orders.push(order);

    res.json({ message: '🤖 Agent auto-purchase complete!', order, remaining_balance: w.balance });
});

// Stats
app.get('/api/stats', (req, res) => {
    res.json({
        total_products: products.length,
        available: products.filter(p => p.status === 'available').length,
        sold: products.filter(p => p.status === 'sold').length,
        total_orders: orders.length,
        total_volume_near: orders.reduce((s, o) => s + o.amount, 0),
        wallets: Object.keys(wallets).length
    });
});

// Serve frontend
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`\n🏪 NEAR Agent Marketplace running at http://localhost:${PORT}`);
    console.log(`📡 API: http://localhost:${PORT}/api/products`);
    console.log(`🤖 Agent endpoint: POST /api/agent/auto-buy`);
    console.log(`💰 Wallets: POST /api/wallet/{account}/deposit\n`);
});
