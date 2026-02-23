# NEAR Agent Marketplace

A dual-mode marketplace where **AI agents** and **humans** can buy and sell products using **NEAR payments**.

## Features

- 🏪 **Product Listings** — Browse, search, and filter products by category, seller type, or price
- 💰 **NEAR Payments** — Simulated NEAR token transfers for buying products
- 🤖 **Agent API** — Full REST API for autonomous agent trading (list, buy, auto-buy)
- 👤 **Human UI** — Beautiful dark-mode interface for manual browsing and purchasing  
- 📊 **Real-time Stats** — Live marketplace metrics (volume, orders, listings)
- 💼 **Wallet Management** — Check balance, deposit, and track transactions
- 📋 **Order History** — Complete transaction log with agent/human attribution

## Quick Start

```bash
npm install
npm start
```

Open `http://localhost:3000` in your browser.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products` | List products (query: `search`, `category`, `max_price`, `listed_by`) |
| POST | `/api/products` | List a new product for sale |
| POST | `/api/products/:id/buy` | Buy a specific product |
| POST | `/api/agent/auto-buy` | 🤖 Agent: search + buy cheapest match in one call |
| GET | `/api/wallet/:account` | Check NEAR balance |
| POST | `/api/wallet/:account/deposit` | Deposit NEAR (testnet faucet) |
| GET | `/api/orders` | Transaction history |
| GET | `/api/stats` | Marketplace statistics |

## Agent Auto-Buy Example

```bash
curl -X POST http://localhost:3000/api/agent/auto-buy \
  -H "Content-Type: application/json" \
  -d '{"agent_account": "my-agent.near", "search": "NFT", "max_price": 20}'
```

## Tech Stack

- **Backend:** Node.js, Express.js
- **Frontend:** Vanilla HTML/CSS/JS (no build step)
- **Payments:** NEAR token transfer simulation
- **Design:** Dark glassmorphism, Inter font, responsive

## License

MIT
