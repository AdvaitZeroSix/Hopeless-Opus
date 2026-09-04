import bycrypt from "bycrypt";

export const hashPassword = async (password) => {
    return await bycrypt.hash(password,10);
};

export const comparePassword = async (candidatePassword, hashedPassword) => {
    return await bycrypt.compare(candidatePassword,hashPassword);
};