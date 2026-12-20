# Toy eCommerce

A toy store with product browsing, categories, wishlist, cart, checkout and order history.

| Part | Built with | Local address |
| --- | --- | --- |
| Frontend | React, TypeScript, Vite, MUI, Redux Toolkit | http://localhost:5173 |
| Backend | Express, JWT login | http://localhost:4000/api |
| Database | MongoDB | `127.0.0.1:27017` |

## Run it locally

### 1. Install the tools

- [Node.js](https://nodejs.org) 22.12 or newer
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), to run MongoDB
- [Git](https://git-scm.com)

### 2. Get the code

```bash
git clone https://github.com/gunjan11-1994/toy_eCommerce.git
cd toy_eCommerce
npm install
```

Run `npm install` in the project root only. The root `package.json` covers the backend too.

### 3. Start the database

Open Docker Desktop, then run:

```bash
docker run -d --name toystore-mongo -p 127.0.0.1:27017:27017 -v toystore_mongo:/data/db mongo:8
```

This creates the container once. The data is kept in the `toystore_mongo` volume.

### 4. Create the `.env` file

Create a file named `.env` in the project root:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/
MONGODB_DB=toys_eCommerce
JWT_SECRET=any-long-random-string
```

Git ignores `.env`. Never commit it.

### 5. Add sample data

```bash
npm run seed
```

This adds 30 sample toys and 6 categories. It only works on a local database and skips collections that already have data.

### 6. Start the backend

```bash
npm run server
```

Check it by opening http://localhost:4000/api/toys. You should see a list of toys as JSON.

### 7. Start the frontend

In a second terminal:

```bash
npm run dev
```

Open http://localhost:5173 and register an account, then log in. The sample data has no user accounts.

### Starting it again later

Open Docker Desktop, then run the last two commands in separate terminals:

```bash
docker start toystore-mongo
npm run server
npm run dev
```

## Deploy to Vercel

1. **Prepare the database.** Create a cluster in [MongoDB Atlas](https://www.mongodb.com/atlas) and add a database user. Under **Network Access**, allow `0.0.0.0/0`, because Vercel does not use fixed IP addresses. Use a strong database password.
2. **Add your data.** Import the `toys` and `categories` collections into the `toys_eCommerce` database. Collection names are case-sensitive. The seed script does not run against Atlas.
3. **Import the repository in Vercel.** Use the `main` branch, with these settings:

   | Setting | Value |
   | --- | --- |
   | Framework Preset | Vite |
   | Root Directory | leave empty |
   | Output Directory | `dist` |

4. **Add the environment variables** under **Settings → Environment Variables**:

   | Name | Value |
   | --- | --- |
   | `MONGODB_URI` | Atlas connection string |
   | `MONGODB_DB` | `toys_eCommerce` |
   | `JWT_SECRET` | a long random string |

5. **Deploy.** If you change a variable later, redeploy for it to take effect.
6. **Check it.** `https://<your-app>.vercel.app/api/toys` should return JSON, and `/shop` should load.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the frontend and forwards `/api` to port 4000 |
| `npm run server` | Starts the backend |
| `npm run seed` | Adds sample data to an empty local database |
| `npm run build` | Type-checks and builds the frontend into `dist/` |
| `npm run preview` | Serves the built frontend, for checking the build |
| `npm run lint` | Runs ESLint |

## Project structure

```text
api/index.js         Entry point for the API on Vercel
server/app.js        Express routes
server/index.js      Entry point for the API locally
server/config/db.js  MongoDB connection
server/seed.js       Sample data
src/                 React app
public/              Images
vercel.json          Vercel routing
```

## API

| Method | Path | What it does |
| --- | --- | --- |
| `POST` | `/api/login` | Checks `username` and `password`, returns a JWT valid for 1 hour |
| `GET` | `/api/:collection` | Lists records. Filter with a query, such as `?userId=1` |
| `GET` | `/api/:collection/:id` | Gets one record |
| `POST` | `/api/:collection` | Creates a record |
| `PATCH` | `/api/:collection/:id` | Updates some fields |
| `PUT` | `/api/:collection/:id` | Replaces a record |
| `DELETE` | `/api/:collection/:id` | Deletes a record |

Collections: `toys`, `categories`, `cart`, `wishlists`, `orders`, `billingAddresses`, `Registration`.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `Database connection failed` | Check that Docker Desktop is open, run `docker start toystore-mongo`, and check `MONGODB_URI`. On Vercel, also check Atlas Network Access. |
| `failed to connect to the docker API` | Docker Desktop is not running. Open it and wait for it to finish starting. |
| Container name `toystore-mongo` is already in use | The container already exists. Run `docker start toystore-mongo`. |
| The shop is empty | Run `npm run seed`, and check that the backend is running. |
| Port 4000 is already in use | Stop the other program. If you set a different `PORT` in `.env`, also change the proxy address in `vite.config.ts`. |
| Vercel shows `NOT_FOUND` on `/shop` or `/api/toys` | Check that Root Directory is empty and that the latest `main` commit is deployed. |

## Known limitations

This is a demo. Fix these before using it with real customers:

- Passwords are stored as plain text.
- Only login checks credentials. Anyone who can reach the API can read or change any record, including user accounts.
- The `Dockerfile` builds the frontend only. It does not include the API or the database.
