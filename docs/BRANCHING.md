# Ramas, entornos y releases

## Ramas = entornos

| Rama | Entorno Railway | URL | Quién hace push |
|---|---|---|---|
| `main` | **production** | `autoworkspace.<tudominio>` | Nadie directamente: solo merge de un PR desde `qa` |
| `qa` | **qa** | `autoworkspace-qa.<tudominio>` | Tú, o los PR desde `feat/*` y `fix/*` |
| `feat/<nombre>`, `fix/<nombre>` | — (solo local o CI) | — | Ramas de trabajo cortas, salen de `qa` |

```
feat/xxx ──PR──▶ qa ──(QA OK)──PR──▶ main
                  │                    │
           deploy a QA         deploy a producción
```

## Flujo de trabajo

```bash
# 1. Empezar un cambio
git checkout qa && git pull
git checkout -b feat/nueva-app-figma

# 2. Trabajar y comprobar
npm run check                 # tests + build; si falla, no se sube
# añade una línea en CHANGELOG.md, en «Sin publicar»
git commit -am "feat: añade Figma al catálogo"
git push -u origin feat/nueva-app-figma

# 3. En GitHub: PR feat/nueva-app-figma → qa → merge
#    → Railway despliega QA → pasa la checklist de docs/DEPLOY.md

# 4. Publicar: PR qa → main → merge → Railway despliega producción
```

Para cambios mínimos se puede hacer commit directo en `qa`, pero **nunca directo en `main`**.

### Prefijos de commit

`feat:` funcionalidad · `fix:` bug · `sec:` seguridad · `docs:` documentación · `refactor:` · `chore:` (dependencias, config).

## Releases (SemVer)

`MAJOR.MINOR.PATCH`:
- **PATCH** (2.0.1): arreglos sin cambios visibles.
- **MINOR** (2.1.0): funcionalidad nueva compatible.
- **MAJOR** (3.0.0): cambios que rompen algo, como el formato de datos o la API.

Al publicar (en `qa`, antes del PR a `main`):
1. Sube `version` en `package.json`.
2. En `CHANGELOG.md`, mueve «Sin publicar» a `## [x.y.z] - AAAA-MM-DD`.
3. `git commit -am "release: vx.y.z"`.
4. Después del merge a `main`:
   ```bash
   git checkout main && git pull
   git tag vx.y.z && git push --tags
   ```

## Hotfix (producción rota)

1. **Primero, rollback:** Railway → production → *Deployments* → el último deploy bueno → **Redeploy**.
2. Arregla en `fix/<nombre>` desde `qa`, valida en QA y haz el PR a `main`.
3. Si es muy urgente: rama `fix/<nombre>` desde `main`, PR a `main` y luego merge de `main` en `qa` para no perder el cambio.

## Protección de ramas (GitHub, una sola vez)

*Settings → Branches → Add branch ruleset* para `main`:
- Require a pull request before merging.
- Require status checks to pass → `check` (el job de `.github/workflows/ci.yml`).
- Block force pushes.

Para `qa`, basta con *Require status checks* y *Block force pushes*.
