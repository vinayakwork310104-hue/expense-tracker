# All-in-One Expense Tracker

**Web app (phone and laptop):** https://expense-tracker.vinayak-work310104.workers.dev

**Or start it on this PC:** double-click `Start Expense Tracker.cmd`. It opens at http://localhost:4321. Keep the small black window open while you use it.

**Your data** is saved only in the browser you use, so always open it in the same one (Chrome is best for voice). Save a backup from Settings now and then.

## Say or type
- `Apple 150 by cash`
- `Chai pe 30 rupaye kharch kiye`
- `Auto 80 and lunch 220`
- `Kal petrol 500 by card`
- `Phone EMI 2400 for 3 months`
- `Blinkit se doodh 60` (saved as "Milk from Blinkit")
- `Sabzi 200, mom will pay back` or `Groceries 500 reimbursed by dad` (comes off your spending once you get the money)
- `Lent Rahul 500`, `Rahul ne 200 wapas kiye`, `Borrowed 1000 from Priya`, `Paid back 300 to Priya`

Hindi words are saved in English. Money lent or borrowed is kept apart from spending.

## For developers
- `app/js/calc.js`: all money calculations. `app/js/parse.js`: understands typed and spoken text. `app/js/hindi.js`: Hindi words and their English names. `app/js/store.js`: saving, backups. `app/js/art.js`: gem and necklace. `app/js/app.js`: screens.
- `npm test` runs the checks. There is nothing to install.
- `design/` holds the early design options.
