# WebApplicationTrade — cargo-appLogistic (Express + mssql & React + Vite)

## Structure du projet
- `backend/` : API REST Node.js + Express connectée à SQL Server (`WebApplicationTrade`) avec authentification `AspNetUsers` et routes CRUD (`Assigne`, `Warehouse`, `WarehouseArchive`, `Shipp`, `dyfCashregister`).
- `frontend/` : Application React + Vite avec page de connexion (`LoginPage`) en première page et gestion CRUD (`CrudManager`).

## Démarrage rapide en local (VS Code)
1. Ouvrir le dossier `cargo-appLogistic` dans **Visual Studio Code**.
2. Copier `.env.example` vers `.env` dans `backend` et `frontend`, puis renseigner `DB_PASSWORD` et `DB_SERVER`.
3. Terminal 1 (`backend`) :
   ```bash
   cd backend
   npm install
   npm run dev
   ```
4. Terminal 2 (`frontend`) :
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Ouvrir ensuite `http://localhost:5173` dans votre navigateur.
