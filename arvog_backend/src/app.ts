import express from "express"
import path from "path"
import swaggerUi from "swagger-ui-express"
import { swaggerSpec } from "./config/swagger"
import appRoutes from "./routes/index"
import ErrorHandler from "./middlewares/errorHandler"
import cors from "cors"

const app = express()

// Body parsing middlewares
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cors())

// Static file serving for uploads
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")))

// Swagger UI Documentation
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec))

app.get("/", (req, res) => {
  res.send("Hello, World! Access API documentation at /api-docs")
})

app.use("/api", appRoutes)

app.use(ErrorHandler)

export default app