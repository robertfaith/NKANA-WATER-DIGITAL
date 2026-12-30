import jwt from "jsonwebtoken";

export interface TokenOptions {
  secret: string;
  issuer: string;
  audience: string;
  expiresIn?: jwt.SignOptions["expiresIn"];
}

export interface CustomerClaims {
  sub: string;
  acc: string;
  typ: "customer";
}

export function signCustomerToken(subject: { userId: string; accountId: string }, o: TokenOptions): string {
  const claims: CustomerClaims = { sub: subject.userId, acc: subject.accountId, typ: "customer" };
  return jwt.sign(claims, o.secret, {
    algorithm: "HS256",
    issuer: o.issuer,
    audience: o.audience,
    expiresIn: o.expiresIn ?? "12h",
  });
}

export function verifyCustomerToken(token: string, o: TokenOptions): CustomerClaims {
  const payload = jwt.verify(token, o.secret, {
    algorithms: ["HS256"],
    issuer: o.issuer,
    audience: o.audience,
  });
  if (typeof payload === "string") throw new Error("Unexpected token payload.");
  const { sub, acc, typ } = payload as Partial<CustomerClaims>;
  if (typ !== "customer" || !sub || !acc) throw new Error("Not a customer token.");
  return { sub, acc, typ };
}
