import assert from "node:assert/strict";
import { test } from "node:test";
import {
  monthStart,
  needIdFrom,
  newNeed,
  parseNeedChange,
  parseNeedInput,
  withNeedInput,
} from "./rules";
import type { Need } from "./types";

test("el identificador sale del nombre, sin tildes ni palabras de relleno", () => {
  assert.equal(needIdFrom("Arriendo del lugar", []), "ARRIENDO-LUGAR");
  assert.equal(needIdFrom("Comida de los animales de la granja", []), "COMIDA-ANIMALES");
  assert.equal(needIdFrom("Útiles & niños", []), "UTILES-NINOS");
});

test("el identificador cabe en el memo de una donación", () => {
  const id = needIdFrom("Mantenimiento extraordinario infraestructura comunitaria", []);
  assert.ok(id.length <= 20, id);
  assert.match(id, /^[A-Z0-9-]+$/);
});

test("dos necesidades con el mismo nombre no comparten identificador", () => {
  assert.equal(needIdFrom("Arriendo", ["ARRIENDO"]), "ARRIENDO-2");
  assert.equal(needIdFrom("Arriendo", ["ARRIENDO", "ARRIENDO-2"]), "ARRIENDO-3");
});

test("ninguna necesidad toma el identificador de las donaciones generales", () => {
  assert.equal(needIdFrom("General", []), "GENERAL-2");
});

test("un nombre sin letras igual recibe identificador", () => {
  assert.equal(needIdFrom("¡¡!!", []), "NECESIDAD");
});

test("una necesidad completa se acepta y la meta queda como número limpio", () => {
  const result = parseNeedInput({
    title: "  Arriendo  del lugar ",
    description: "El espacio donde los niños pasan el día.",
    monthlyGoal: "350,50",
  });
  assert.deepEqual(result, {
    ok: true,
    input: {
      title: "Arriendo del lugar",
      description: "El espacio donde los niños pasan el día.",
      monthlyGoal: "350.5",
    },
  });
});

test("la meta mensual es opcional", () => {
  const result = parseNeedInput({ title: "Arriendo", description: "El lugar.", monthlyGoal: "" });
  assert.equal(result.ok && result.input.monthlyGoal, null);
});

test("se rechazan el nombre vacío, la descripción larga y una meta que no es un monto", () => {
  const result = parseNeedInput({
    title: " ",
    description: "x".repeat(200),
    monthlyGoal: "mucho",
  });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.title);
  assert.match(result.errors.description ?? "", /200 caracteres/);
  assert.ok(result.errors.monthlyGoal);
});

test("una meta de cero o negativa se rechaza", () => {
  const base = { title: "Arriendo", description: "El lugar." };
  assert.equal(parseNeedInput({ ...base, monthlyGoal: "0" }).ok, false);
  assert.equal(parseNeedInput({ ...base, monthlyGoal: "-5" }).ok, false);
});

test("una necesidad nueva queda activa y su identificador evita los ya usados", () => {
  const input = { title: "Arriendo del lugar", description: "El lugar.", monthlyGoal: null };
  const now = new Date("2026-12-12T12:00:00-05:00");
  const first = newNeed(input, [], ["RAIZ-001"], now);
  assert.equal(first.id, "ARRIENDO-LUGAR");
  assert.equal(first.active, true);
  assert.equal(first.createdAt, now.toISOString());
  assert.equal(newNeed(input, [first], [], now).id, "ARRIENDO-LUGAR-2");
});

test("editar una necesidad no cambia su identificador ni su estado", () => {
  const need: Need = {
    id: "ARRIENDO-LUGAR",
    title: "Arriendo",
    description: "Antes",
    monthlyGoal: null,
    active: false,
    createdAt: "2026-12-12T17:00:00.000Z",
  };
  const edited = withNeedInput(need, { title: "Arriendo del salón", description: "Después", monthlyGoal: "400" });
  assert.equal(edited.id, "ARRIENDO-LUGAR");
  assert.equal(edited.active, false);
  assert.equal(edited.title, "Arriendo del salón");
  assert.equal(edited.monthlyGoal, "400");
});

test("el mes empieza a la medianoche de Colombia, no a la de Londres", () => {
  assert.equal(monthStart(new Date("2026-12-12T12:00:00-05:00")).toISOString(), "2026-12-01T05:00:00.000Z");
  // El 1 de enero a las 2 a. m. en Londres todavía es 31 de diciembre en Bogotá.
  assert.equal(monthStart(new Date("2027-01-01T02:00:00Z")).toISOString(), "2026-12-01T05:00:00.000Z");
});

const rent: Need = {
  id: "ARRIENDO-LUGAR",
  title: "Arriendo del lugar",
  description: "Para pagar el arriendo de la sede.",
  monthlyGoal: "300",
  active: true,
  createdAt: "2026-12-12T17:00:00.000Z",
};

test("pausar una necesidad no obliga a reenviar sus textos ni cambia su identificador", () => {
  const result = parseNeedChange(rent, { active: false });
  assert.ok(result.ok);
  assert.deepEqual(result.need, { ...rent, active: false });
});

test("editar una necesidad cambia solo lo que llega", () => {
  const result = parseNeedChange(rent, { title: "  Arriendo de la sede ", monthlyGoal: "350,5" });
  assert.ok(result.ok);
  assert.equal(result.need.title, "Arriendo de la sede");
  assert.equal(result.need.monthlyGoal, "350.5");
  assert.equal(result.need.description, rent.description);
  assert.equal(result.need.id, "ARRIENDO-LUGAR");
  assert.equal(result.need.active, true);
});

test("una meta vacía o nula quita la meta mensual", () => {
  for (const monthlyGoal of [null, ""]) {
    const result = parseNeedChange(rent, { monthlyGoal });
    assert.ok(result.ok);
    assert.equal(result.need.monthlyGoal, null);
  }
});

test("una edición con datos inválidos dice qué campo corregir y no cambia nada", () => {
  const result = parseNeedChange(rent, { title: "", monthlyGoal: "mucho" });
  assert.ok(!result.ok);
  assert.ok(result.errors.title);
  assert.ok(result.errors.monthlyGoal);
  assert.equal(result.errors.description, undefined);
});
