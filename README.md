# Painel Nova Jovens

Frequência das músicas do Nova Jovens em 2026. O site está em `docs` e abre no navegador sem instalação.

## Ver no computador

```bash
cd docs
python3 -m http.server 8080
```

Abra [http://localhost:8080](http://localhost:8080). Ctrl+C encerra o servidor.

## Publicar

O repositório é [worship-team-2026](https://github.com/DDantasL/worship-team-2026).

```bash
git push -u origin main
```

Em **Settings → Pages**, escolha a branch `main` e a pasta `/docs`. O site fica em [https://DDantasL.github.io/worship-team-2026/](https://DDantasL.github.io/worship-team-2026/).

Para atualizar, altere `docs` e envie de novo:

```bash
git add docs
git commit -m "Atualiza o painel."
git push
```
