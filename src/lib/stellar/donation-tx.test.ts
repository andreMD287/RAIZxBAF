import assert from "node:assert/strict";
import { test } from "node:test";
import {
  Account,
  Asset,
  BASE_FEE,
  Keypair,
  Memo,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import type { CampaignConfig } from "../campaign/types";
import { toStroops } from "../campaign/money";
import {
  campaignTarget,
  DonationError,
  donationMemoOf,
  validateSignedDonation,
  type DonationTarget,
} from "./donation-tx";
import { NETWORK_PASSPHRASE, USDC } from "./network";

const donor = Keypair.random();
const foundation = Keypair.random();
const matchDonor = Keypair.random();

const config: CampaignConfig = {
  id: "RAIZ-001",
  title: "Campaña de prueba",
  foundationName: "Fundación de prueba",
  program: "Programa de prueba",
  matchDonorName: "Donante de prueba",
  goalAmount: "200",
  matchAmount: "200",
  startsAt: "2026-12-12T08:00:00-05:00",
  deadline: "2026-12-13T23:59:00-05:00",
  foundationAddress: foundation.publicKey(),
  matchDonorAddress: matchDonor.publicKey(),
  verifierAddress: Keypair.random().publicKey(),
  resolverAddress: Keypair.random().publicKey(),
  escrowContractId: null,
  events: [],
};

interface TxOptions {
  signer?: Keypair;
  destination?: string;
  asset?: Asset;
  memo?: Memo;
  sign?: boolean;
  extraOperation?: boolean;
}

function donationXdr(options: TxOptions = {}): string {
  const signer = options.signer ?? donor;
  const payment = Operation.payment({
    destination: options.destination ?? foundation.publicKey(),
    asset: options.asset ?? USDC,
    amount: "12.5000000",
  });
  const builder = new TransactionBuilder(new Account(signer.publicKey(), "1"), {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(payment)
    .addMemo(options.memo ?? Memo.text("RAIZ-001"))
    .setTimeout(300);
  if (options.extraOperation) builder.addOperation(payment);
  const tx = builder.build();
  if (options.sign !== false) tx.sign(signer);
  return tx.toXDR();
}

const target = campaignTarget(config);
const needTarget: DonationTarget = {
  foundationAddress: foundation.publicKey(),
  memo: "ARRIENDO-LUGAR",
  excludedDonors: [foundation.publicKey()],
};

function assertRejected(
  xdr: string,
  code: DonationError["code"] = "invalid_transaction",
  to: DonationTarget = target,
) {
  assert.throws(
    () => validateSignedDonation(xdr, to),
    (error: unknown) => error instanceof DonationError && error.code === code,
  );
}

test("acepta una donación firmada a la fundación con el memo de la campaña", () => {
  const donation = validateSignedDonation(donationXdr(), target);
  assert.equal(donation.donor, donor.publicKey());
  assert.equal(donation.amount, toStroops("12.5"));
});

test("rechaza una transacción sin firmar o que no se puede leer", () => {
  assertRejected(donationXdr({ sign: false }));
  assertRejected("esto no es una transacción");
});

test("rechaza un pago a otra cuenta, con otro token o con otro memo", () => {
  assertRejected(donationXdr({ destination: Keypair.random().publicKey() }));
  assertRejected(donationXdr({ asset: new Asset("USDC", Keypair.random().publicKey()) }));
  assertRejected(donationXdr({ asset: Asset.native() }));
  assertRejected(donationXdr({ memo: Memo.text("OTRA") }));
  assertRejected(donationXdr({ memo: Memo.none() }));
});

test("rechaza transacciones con más de una operación", () => {
  assertRejected(donationXdr({ extraOperation: true }));
});

test("la fundación y el donante de la contrapartida no pueden donar a la meta", () => {
  assertRejected(donationXdr({ signer: matchDonor }), "donor_not_allowed");
});

test("acepta una donación con el memo de una necesidad y rechaza la de otro destino", () => {
  const xdr = donationXdr({ memo: Memo.text("ARRIENDO-LUGAR") });
  assert.equal(validateSignedDonation(xdr, needTarget).amount, toStroops("12.5"));
  assertRejected(xdr);
  assertRejected(donationXdr(), "invalid_transaction", needTarget);
});

test("el donante de la contrapartida sí puede donar a una necesidad", () => {
  const xdr = donationXdr({ signer: matchDonor, memo: Memo.text("ARRIENDO-LUGAR") });
  assert.equal(validateSignedDonation(xdr, needTarget).donor, matchDonor.publicKey());
});

test("la fundación no puede donarse a sí misma en ningún destino", () => {
  const xdr = donationXdr({ signer: foundation, memo: Memo.text("ARRIENDO-LUGAR") });
  assertRejected(xdr, "donor_not_allowed", needTarget);
  assertRejected(donationXdr({ signer: foundation }), "donor_not_allowed");
});

test("lee el memo de una transacción firmada para saber a dónde va", () => {
  assert.equal(donationMemoOf(donationXdr()), "RAIZ-001");
  assert.equal(donationMemoOf(donationXdr({ memo: Memo.text("GENERAL") })), "GENERAL");
  assert.equal(donationMemoOf(donationXdr({ memo: Memo.none() })), null);
  assert.equal(donationMemoOf("esto no es una transacción"), null);
});
