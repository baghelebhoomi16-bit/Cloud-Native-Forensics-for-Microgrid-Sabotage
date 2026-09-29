# SOC Dashboard Frontend (React + Vite)

## Overview
Built with React 18, Vite, and customized CSS design tokens for high-performance cyber-defense visualization.

## Running Locally
```powershell
cd dashboard/frontend
npm install
npm run dev
```
The dashboard runs at `http://localhost:3000` and automatically proxies `/api` calls to the FastAPI backend at `http://localhost:8000`.

## Production Build
```powershell
npm run build
```
Generates optimized static assets in `dist/`.
