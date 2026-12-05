# Bacheca BIOGLOW

Strumento per la LIM del corso LEGO / FIRST LEGO League 2026-27. Un solo file (`index.html`), nessuna installazione, funziona anche senza internet.

## Come si usa
1. Copia `index.html` sul computer della LIM (chiavetta o Drive) e aprilo con Chrome o Edge.
2. Premi "Schermo intero" in alto a destra.
3. Squadre: nome, simbolo o foto del logo, colore (fino a 6 squadre).
4. Punti e badge: +1, +5, −1 e badge dei Core Values per ogni squadra.
5. Quiz: 27 domande su gara, natura, specie. Mostra la risposta e assegna i punti alle squadre giuste.
6. Timer: Robot Game 2:30, presentazione 5:00, giuria 35:00 o a scelta. Il conto resta visibile in alto in tutte le schede.
7. Scaletta: i passi delle lezioni 1 e 2 con i minuti; "Avvia" fa partire il timer del passo.
8. Sorteggio: carte della rete della vita, ruoli, squadre (senza ripetizioni).

## Dati
Squadre, punti e badge sono salvati nel browser del computer. Dal pulsante "Dati" si scarica una copia e la si ricarica su un altro dispositivo.

## Modifiche
- Domande del quiz: array `QUIZ` in `index.html`.
- Passi delle lezioni: oggetto `SCALETTE`.
- Carte e ruoli del sorteggio: `CARTE` e `RUOLI`.

## Prossimo passo (telefoni)
Per far rispondere le squadre dal proprio telefono servirà un piccolo servizio online con aggiornamenti in tempo reale (Supabase) e l'hosting della pagina (Render, sito statico con cartella `app`). Stato attuale: tutto locale, nessun account.
