import server from "./server";
export const getAllProducts = () => {
    return server.get("/product");
}