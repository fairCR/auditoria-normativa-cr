inductive Estado where
  | vigente | derogado | sinVigencia | sinDatos
  deriving DecidableEq

inductive Contexto where
  | ninguno | excepcion | reconduccion
  deriving DecidableEq

inductive Resultado where
  | vigente | derogado | sinVigencia | sinCobertura | excepcion | reconducida
  deriving DecidableEq

def clasificar (estado : Estado) (contexto : Contexto) : Resultado :=
  match estado, contexto with
  | .sinDatos, _ => .sinCobertura
  | .derogado, .excepcion => .excepcion
  | .derogado, .reconduccion => .reconducida
  | .derogado, .ninguno => .derogado
  | .vigente, _ => .vigente
  | .sinVigencia, _ => .sinVigencia

theorem sinDatosImplicaSinCobertura (contexto : Contexto) :
    clasificar .sinDatos contexto = .sinCobertura := rfl

theorem derogacionSinContextoActivaAlerta :
    clasificar .derogado .ninguno = .derogado := rfl

theorem excepcionYReconduccionSonDistintas :
    clasificar .derogado .excepcion ≠ clasificar .derogado .reconduccion := by decide

def enIntervalo (fecha desde : Nat) (hasta : Option Nat) : Bool :=
  decide (desde ≤ fecha) && (hasta.map (fun fin => decide (fecha < fin))).getD true

theorem excluyeLimiteSuperior (desde fin : Nat) :
    enIntervalo fin desde (some fin) = false := by simp [enIntervalo]

theorem incluyeLimiteInferior (desde : Nat) :
    enIntervalo desde desde none = true := by simp [enIntervalo]

def afectaDirectamente (origenRetirado coincide destinoConfirmado : Bool) : Bool :=
  !origenRetirado && coincide && destinoConfirmado

theorem retiraRemisionesDeUnOrigenRetirado (coincide confirmado : Bool) :
    afectaDirectamente true coincide confirmado = false := rfl

theorem exigeIdentidadDelDestino (origenRetirado confirmado : Bool) :
    afectaDirectamente origenRetirado false confirmado = false := by
  cases origenRetirado <;> rfl

def compararFecha (posible conocida coincide otraOficial : Bool) : String :=
  if !posible then "imposible"
  else if !conocida then "sin-datos"
  else if coincide then "coincide"
  else if otraOficial then "otra-fecha"
  else "discordante"

def Resultado.codigo : Resultado → String
  | .vigente => "vigente"
  | .derogado => "derogado"
  | .sinVigencia => "sin-vigencia"
  | .sinCobertura => "sin-cobertura"
  | .excepcion => "excepcion"
  | .reconducida => "reconducida"

-- Salida usada por verificar.cjs para cotejar las reglas de JavaScript con Lean.
def main : IO Unit := do
  let estados := [Estado.vigente, .derogado, .sinVigencia, .sinDatos]
  let contextos := [Contexto.ninguno, .excepcion, .reconduccion]
  for estado in estados do
    for contexto in contextos do
      IO.println (clasificar estado contexto).codigo
  for dia in [20221130, 20221201, 20240806, 20240807, 20250225, 20250226] do
    IO.println (enIntervalo dia 20221201 (some 20240807))
    IO.println (enIntervalo dia 20240807 none)
  for origenRetirado in [false, true] do
    for coincide in [false, true] do
      for confirmado in [false, true] do
        IO.println (afectaDirectamente origenRetirado coincide confirmado)
  for posible in [false, true] do
    for conocida in [false, true] do
      for coincide in [false, true] do
        for otraOficial in [false, true] do
          IO.println (compararFecha posible conocida coincide otraOficial)
