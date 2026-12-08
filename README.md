# Course File Management - Marks Manager

This is a frontend-only marks-management application. It supports demo login,
manual student marks entry, Excel import, automatic reduced-IA/total/percentage
calculation, and Excel export.

## Run with Docker Desktop

1. Install and open Docker Desktop.
2. Open PowerShell in this project folder.
3. Run:

```powershell
docker compose up --build
```

4. Open `http://localhost:8080` in a browser.

To stop the application, press `Ctrl+C`, then run:

```powershell
docker compose down
```

## Run without Docker

```powershell
npm install
npm run dev
```

Then open `http://localhost:5173`.
