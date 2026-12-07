# Bacheca BIOGLOW (versione online)

App per il corso LEGO / FIRST LEGO League 2026-27: la LIM dell'insegnante e i telefoni o tablet degli alunni, collegati in tempo reale. I dati sono salvati su Postgres (Supabase).

## Cosa fa
- **Insegnante (LIM):** crea il corso, gestisce squadre, punti e badge, timer e scaletta degli 11 incontri (checklist e note salvate), due squadre, feedback del pubblico, simulazione giuria, download dei materiali, lancia quiz e attività sui telefoni, vede le risposte e le foto delle squadre.
- **Alunni (telefono o tablet):** entrano con il codice (o il QR), scelgono la squadra, rispondono ai quiz, compilano il quaderno digitale, scelgono nome e logo della squadra.
- **Contenuti:** 11 incontri con 73 domande di quiz e 41 attività (`server/content.js`).

## Struttura
- `server/` server Node (HTTP + WebSocket), `db.js` crea le tabelle da solo al primo avvio.
- `public/` interfaccia web (nessuna build).
- `test/e2e.js` test end-to-end (insegnante + 2 alunni).

## Variabili d'ambiente
| Nome | Descrizione |
|---|---|
| `DATABASE_URL` | stringa di connessione Postgres (Supabase: "Session pooler") |
| `PORT` | impostata da Render |
| `PGSSL=disable` | solo per un Postgres locale |

## Avvio in locale
```bash
npm install
DATABASE_URL=postgres://utente@localhost/bacheca PGSSL=disable npm start
```

## Sicurezza e privacy
- Le azioni dell'insegnante richiedono un token ottenuto con codice del corso e PIN (PIN salvato con hash scrypt).
- Gli alunni inseriscono solo nome o soprannome. Le richieste sono limitate e le immagini controllate.
- I corsi non usati da 180 giorni vengono cancellati; l'insegnante può eliminare il corso in ogni momento (scheda Classe).
- Prima di usarla con i ragazzi (12-14 anni), controllare con la scuola regole su dati e dispositivi.
