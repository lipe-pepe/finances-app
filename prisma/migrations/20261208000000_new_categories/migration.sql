-- Categorias novas (feature 024, FR-024). Só dados; repetir não duplica.
INSERT INTO "categories" ("name") VALUES ('Pets'), ('Trabalho'), ('Compras')
ON CONFLICT ("name") DO NOTHING;
