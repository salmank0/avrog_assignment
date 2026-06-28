import app from "./app";
const NODE_ENV = process.env.NODE_ENV || "development";
if (NODE_ENV === "development") {
    console.log("Running in development mode");
}
app.listen(3006, () => {
    console.log("Server is running on port 3006");
});
