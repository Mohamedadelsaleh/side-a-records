# Side A Records

A second-hand record shop storefront: browse the crate, filter by genre and condition, read a record's page, build a cart, check out with a discount code, then track the order and keep an account. No framework, no build step: seven static pages sharing one design system, with the cart, orders and account held in localStorage so the whole purchase journey works end to end.

## Pages

- `index.html` - the shop front: featured records, staff picks, how it works
- `shop.html` - the crate, filterable by genre, condition and price
- `product.html` - a single record: condition notes, tracklist, add to cart
- `cart.html` - line items, quantity, discount codes (`SIDEA10`, `FIRSTPRESS`)
- `checkout.html` - delivery details, payment step, order confirmation
- `orders.html` - order history with status per order
- `account.html` - saved details and addresses

## Running it

Open `index.html`, or serve the folder: `python3 -m http.server 8000`.

## Notes

Vanilla HTML, CSS and JavaScript. Fonts are self-hosted. Cart, orders and account live in `localStorage`; there is no backend, so a "payment" confirms an order rather than charging anything.
