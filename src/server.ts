import express from "express";
import { PrismaClient } from "@prisma/client";

const port = 3000;
const app = express();
const prisma = new PrismaClient();

app.use(express.json());

app.get("/movies", async (_, res) => {
    const movies = await prisma.movie.findMany({
        orderBy: { title: "asc" },
        include: { genres: true, languages: true },
    });
    res.json(movies);
});

app.post("/movies", async (req, res) => {
    const { title, genre_id, language_id, oscar_count, release_date } =
        req.body;

    try {
        // Primeiro faz uma verificação se no banco já exite um filme com o nome que está sendo enviado. Com o mode: insensitive, ele ignora UpperCase.
        const movieWithSameTitle = await prisma.movie.findFirst({
            where: {
                title: { equals: title, mode: "insensitive" },
            },
        });

        // Passamos um if para que se caso venha um filme já cadastrado, nos dá um retorno com o status
        if (movieWithSameTitle) {
            return res.status(409).send({
                message: "Já existe um filme cadastrado com esse título.",
            });
        }

        // Após a verificação, é feito o cadastro do filme no banco
        await prisma.movie.create({
            data: {
                title,
                genre_id,
                language_id,
                oscar_count,
                release_date: new Date(release_date),
            },
        });
    } catch (error) {
        return res
            .status(500)
            .send({ message: "Falha ao cadastrar um filme." });
    }
    res.status(201).send();
});

app.put("/movies/:id", async (req, res) => {
    // Pegar o id do registro que vai ser atualizado
    const id = Number(req.params.id);

    try {
        const movie = prisma.movie.findUnique({
            where: {
                id,
            },
        });

        if (!movie) {
            return res.status(404).send({ message: "Filme não encontrado" });
        }

        const data = {
            ...req.body,
        };
        data.release_date = data.release_date
            ? new Date(data.release_date)
            : undefined;

        // Pegar os dados do filme que será atualizado e atualizar ele no Prisma
        await prisma.movie.update({
            where: {
                id,
            },
            data: data,
        });
    } catch (error) {
        return res
            .status(500)
            .send({ message: "Falha ao atualizar o registro do filme" });
    }
    // Retornar o status correto informando que o filme foi atualizado
    res.status(200).send();
});

app.listen(port, () => {
    console.log(`Servidor em execução na porta ${port}`);
});
