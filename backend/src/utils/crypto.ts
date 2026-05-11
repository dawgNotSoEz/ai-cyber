import crypto from "crypto";
import bcrypt from "bcryptjs";

export const sha256 = (value: Buffer | string) => crypto.createHash("sha256").update(value).digest("hex");
export const randomToken = () => crypto.randomBytes(32).toString("hex");
export const hashSecret = (value: string) => bcrypt.hash(value, 12);
export const compareSecret = (value: string, hash: string) => bcrypt.compare(value, hash);
