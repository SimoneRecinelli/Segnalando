import {
  boolean,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// Specchio delle tabelle gia' create su Neon. Se cambiate il database, aggiornate anche questo file.

export const statoSegnalazione = pgEnum("stato_segnalazione", [
  "ricevuta",
  "contattato",
  "incarico",
  "atto_firmato",
  "pagato",
]);

export const tipoImmobile = pgEnum("tipo_immobile", [
  "appartamento",
  "casa_indipendente",
  "villa",
  "terreno",
  "locale_commerciale",
  "altro",
]);

export const metodoPagamento = pgEnum("metodo_pagamento", ["bonifico", "paypal"]);

export const segnalatori = pgTable("segnalatori", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  cellulare: text("cellulare").notNull(),
  emailVerificataIl: timestamp("email_verificata_il", { withTimezone: true }),
  creatoIl: timestamp("creato_il", { withTimezone: true }).notNull().defaultNow(),
});

export const verificheEmail = pgTable("verifiche_email", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  codiceHash: text("codice_hash").notNull(),
  scadenza: timestamp("scadenza", { withTimezone: true }).notNull(),
  tentativi: integer("tentativi").notNull().default(0),
  creatoIl: timestamp("creato_il", { withTimezone: true }).notNull().defaultNow(),
});

export const agenzie = pgTable("agenzie", {
  id: uuid("id").primaryKey().defaultRandom(),
  nome: text("nome").notNull(),
  referente: text("referente"),
  email: text("email"),
  attiva: boolean("attiva").notNull().default(true),
});

export const segnalazioni = pgTable(
  "segnalazioni",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tokenHash: text("token_hash").notNull().unique(),
    stato: statoSegnalazione("stato").notNull().default("ricevuta"),
    indirizzo: text("indirizzo").notNull(),
    comune: text("comune").notNull(),
    cap: text("cap"),
    tipo: tipoImmobile("tipo").notNull(),
    haCantina: boolean("ha_cantina").notNull().default(false),
    haBox: boolean("ha_box").notNull().default(false),
    haPostoAuto: boolean("ha_posto_auto").notNull().default(false),
    haGiardino: boolean("ha_giardino").notNull().default(false),
    note: text("note"),
    segnalatoreId: uuid("segnalatore_id")
      .notNull()
      .references(() => segnalatori.id),
    proprietarioNome: text("proprietario_nome"),
    proprietarioTelefono: text("proprietario_telefono"),
    proprietarioEmail: text("proprietario_email"),
    proprietarioDatiScadenzaIl: timestamp("proprietario_dati_scadenza_il", { withTimezone: true }),
    importo: numeric("importo", { precision: 8, scale: 2 }),
    importoMotivazione: text("importo_motivazione"),
    agenziaId: uuid("agenzia_id").references(() => agenzie.id),
    creatoIl: timestamp("creato_il", { withTimezone: true }).notNull().defaultNow(),
    aggiornatoIl: timestamp("aggiornato_il", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("segnalazioni_stato_idx").on(t.stato), index("segnalazioni_agenzia_idx").on(t.agenziaId)],
);

export const cambiStato = pgTable("cambi_stato", {
  id: uuid("id").primaryKey().defaultRandom(),
  segnalazioneId: uuid("segnalazione_id")
    .notNull()
    .references(() => segnalazioni.id, { onDelete: "cascade" }),
  da: statoSegnalazione("da"),
  a: statoSegnalazione("a").notNull(),
  nota: text("nota"),
  data: timestamp("data", { withTimezone: true }).notNull().defaultNow(),
});

export const pagamenti = pgTable("pagamenti", {
  id: uuid("id").primaryKey().defaultRandom(),
  segnalazioneId: uuid("segnalazione_id")
    .notNull()
    .unique()
    .references(() => segnalazioni.id),
  intestatario: text("intestatario"),
  ibanCifrato: text("iban_cifrato"),
  metodo: metodoPagamento("metodo"),
  importo: numeric("importo", { precision: 8, scale: 2 }),
  richiestoIl: timestamp("richiesto_il", { withTimezone: true }),
  pagatoIl: timestamp("pagato_il", { withTimezone: true }),
});

export const consensi = pgTable("consensi", {
  id: uuid("id").primaryKey().defaultRandom(),
  segnalazioneId: uuid("segnalazione_id")
    .notNull()
    .references(() => segnalazioni.id, { onDelete: "cascade" }),
  dichiaraTitoloProprietario: boolean("dichiara_titolo_proprietario").notNull().default(false),
  versioneInformativa: text("versione_informativa").notNull(),
  ipHash: text("ip_hash"),
  data: timestamp("data", { withTimezone: true }).notNull().defaultNow(),
});

export const utentiBackoffice = pgTable("utenti_backoffice", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  ruolo: text("ruolo").notNull().default("admin"),
});
