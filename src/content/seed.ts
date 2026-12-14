import type { StoreFile } from "../lib/campaign/store";

/**
 * Los datos con los que arranca el sitio cuando todavía no se ha guardado
 * nada: la primera campaña y las necesidades de la fundación.
 *
 * Solo trae lo que ya es público en la red de pruebas de Stellar: direcciones
 * de cuentas, el contrato del aporte y los enlaces a sus transacciones. No
 * lleva llaves ni datos de personas.
 */
export const seedStore: StoreFile = {
  "campaigns": [
    {
      "id": "RAIZ-001",
      "title": "Brillo Compartido",
      "foundationName": "Fundación Semillas de Amor",
      "program": "Útiles, cuadernos y materiales de arte para que los niños y niñas del refuerzo escolar empiecen el año con todo listo. Si la comunidad cumple la meta, el aporte del aliado alcanza además para renovar los cuentos de la biblioteca.",
      "matchDonorName": "Un aliado de la fundación",
      "goalAmount": "200",
      "matchAmount": "200",
      "startsAt": "2026-12-12T15:35:43.628Z",
      "deadline": "2026-12-13T23:59:00-05:00",
      "foundationAddress": "GBAS5XMZFLNN3AAMT356PHLQ2SMXJSYHDAHM372GXQ7QPX4R6HQKK4AV",
      "matchDonorAddress": "GANS3F2FKIBBGVEQ2IPW3YDLQGJ5P4WARU44TKZZXJGE4PAWGPIWXR5C",
      "verifierAddress": "GBFAPE5VPSD6X6ACBGT2ZGPMALGNPEPQDI4QSVULEIXK336BFZRQ56X6",
      "resolverAddress": "GC22RRPQ7IESY2SV7FTCHCLBUIZPJMV76WHTCBPT2AEWRMU7JQUHQCBC",
      "escrowContractId": "CBTZRDKCLZVYZMTDNPDVVR2F2RZ5DSL5XMFZ6Y5IFB3NPF7OLRS5C4Z7",
      "events": [
        {
          "kind": "match_locked",
          "at": "2026-12-12T16:35:04.152Z",
          "txUrl": "https://stellar.expert/explorer/testnet/tx/5035df1a63bcdaa8d4e5102391caadda9f458bd38bfef75a0ce9bbb573a5750b"
        }
      ]
    }
  ],
  "needs": [
    {
      "id": "ARRIENDO-LUGAR",
      "title": "Arriendo del lugar",
      "description": "Ayuda a pagar el arriendo de la sede de la fundación.",
      "monthlyGoal": null,
      "active": true,
      "createdAt": "2026-12-12T17:31:07.901Z"
    },
    {
      "id": "COMIDA-ANIMALES",
      "title": "Comida de los animales de la granja",
      "description": "Ayuda a comprar el alimento de los animales de la granja.",
      "monthlyGoal": null,
      "active": true,
      "createdAt": "2026-12-12T17:31:07.949Z"
    }
  ]
};
