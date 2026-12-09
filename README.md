# Virtual Stock Portfolio Tracker

A web version of the OOP mini project: **StockHolding objects sorted by profit/loss using a Comparator, with live simulated price ticks.**

## OOP concepts shown
- **Class and encapsulation:** `StockHolding` holds the data and calculates its own profit/loss and return %.
- **Composition:** `Portfolio` owns a list of `StockHolding` objects.
- **Comparator:** `Comparators` in `app.js` are passed to `portfolio.sorted(...)`, like `list.sort(comparator)` in Java.
- **Simulation:** `StockHolding.tick()` moves the price randomly on a timer.

## Run locally
Open `index.html` in a browser. No build step or install needed.

## Deploy
1. Push this folder to a GitHub repository.
2. On vercel.com choose **Add New → Project**, import the repository, keep the defaults (Framework Preset: Other) and click **Deploy**.

Prices are simulated and not real market data.
