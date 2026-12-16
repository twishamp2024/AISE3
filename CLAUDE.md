# CLAUDE.md — Project Instructions

# 1. Global Art Direction

## 1.1 Mandatory Visual Style

The entire game MUST follow a consistent LOW-POLY 3D art direction.

Low-poly is a global project-wide design requirement, not an optional visual preference.

This requirement applies to every dimension and every visual asset throughout the game.

## 1.2 Assets Covered

All of the following must follow the established low-poly visual style:

- Player characters and character animations
- NPCs and creatures
- Terrain, landscapes and mountains
- Trees, plants and vegetation
- Buildings and architectural structures
- Roads, bridges and pathways
- Vehicles and transportation systems
- Equipment and interactive objects
- Portals and environmental structures
- The Nexus hub
- Environmental decorations
- 3D visual effects and particles

The user interface should maintain a cohesive visual identity with the game's art direction.

## 1.3 Geometry and Materials

Preferred characteristics:

- Simplified polygonal geometry.
- Flat-shaded or intentionally stylized materials.
- Clean geometric silhouettes.
- Controlled polygon counts.
- Carefully selected colour palettes.
- Simplified environmental details.
- Minimal reliance on high-resolution textures.
- Consistent object proportions.

Use smooth shading selectively when it improves the appearance of an object without breaking the overall low-poly aesthetic.

## 1.4 Visual Consistency

All five dimensions must look like parts of the same game.

The environments may have different architectural styles, colours, lighting and atmospheres, but their underlying visual language must remain consistent.

Dimensions:

1. Forgotten Ruins
2. Red Frontier
3. Frozen Outpost
4. Iron District
5. Unknown Planet

The Nexus must follow the same visual direction.

## 1.5 Asset Selection and Creation

When creating, generating, importing or selecting assets:

- Prefer assets designed specifically for low-poly games.
- Do not introduce photorealistic assets.
- Avoid mixing realistic characters with stylized environments.
- Avoid unnecessarily detailed high-poly models.
- Prefer reusable modular assets where appropriate.
- Optimize geometry, materials and textures for browser-based rendering.

**Do not introduce any external asset. Make everything using code.**

## 1.6 Performance Considerations

Low-poly design must also support browser performance.

- Reuse geometries and materials where possible.
- Avoid unnecessary draw calls.
- Use instancing for repeated environmental objects.
- Optimize GLTF/GLB assets.
- Avoid excessive real-time lighting and shadows.
- Use level-of-detail techniques when appropriate.

## 1.7 Mandatory Compliance

Before introducing a new visual asset or environment, check that it follows this project's low-poly art direction.

When uncertain about an asset's visual compatibility, ask for clarification rather than silently introducing a different art style.

Do not sacrifice the established visual consistency for additional graphical detail.

---

# 2. Graphify-Assisted Development

Graphify is the project's architectural knowledge source.

Use Graphify to understand the existing codebase, discover relationships between components and identify the potential impact of proposed changes.

Graphify must be consulted before implementing any development request, including:

- New features and functionality.
- Existing feature modifications.
- Bug fixes.
- Refactoring.
- Performance improvements.
- Architectural changes.
- Other source-code modifications.

## 2.1 Understand Before Changing

Before modifying existing code:

1. Query the Graphify knowledge graph for relevant components and relationships.
2. Identify dependencies, connected systems and potentially affected components.
3. Explore the relevant source files to understand their actual implementation.
4. Check whether the proposed change conflicts with existing architecture or functionality.

Never rely exclusively on Graphify. Always verify important architectural information against the actual source code.

## 2.2 Plan Before Implementation

Before writing or modifying code:

- Identify the files, classes, functions and systems involved.
- Understand the impact on existing functionality.
- Identify potential side effects and dependencies.
- Choose an implementation approach consistent with the existing architecture.
- Prepare a sensible implementation plan.

For substantial architectural changes, explain the plan to the user before proceeding.

Avoid unnecessary modifications to unrelated components.

## 2.3 Implement the Changes

Implement the planned changes while respecting:

- Existing project architecture.
- Established coding conventions.
- Existing functionality.
- Performance requirements.
- Global visual and technical requirements.

Prefer maintainable, modular and reusable implementations.

Do not introduce unnecessary dependencies or technologies.

## 2.4 Validate the Implementation

After implementation:

- Run relevant tests.
- Perform appropriate build checks.
- Verify affected functionality.
- Investigate and fix discovered problems.
- Ensure that the implementation does not introduce avoidable regressions.

Do not consider the task complete merely because the code has been written.

## 2.5 Synchronize Graphify

After successful implementation and validation, update the project's Graphify knowledge graph.

- Use the actual Graphify update or rebuild procedure supported by the installed version.
- Consult the installed Graphify documentation or existing project configuration when necessary.
- Ensure the graph reflects the latest source code, dependencies and architectural relationships.
- Verify that graph generation completed successfully.
- Do not rely on stale graph data.
- Do not invent Graphify commands or claim successful synchronization without verification.

Graphify must be updated before creating the Git commit.

If synchronization fails, investigate and retry. Do not proceed with a commit until it succeeds.

---

# 3. Git Workflow and GitHub Synchronization

## 3.1 Repository Information

All project development must be maintained in the following GitHub repository:

Repository: https://github.com/twishamp2024/AISE3.git

Default branch: `main`

## 3.2 Mandatory Commit and Push

Git synchronization is a mandatory part of completing every development task.

After successful implementation, validation and Graphify synchronization:

1. Inspect the working tree using `git status`.
2. Review modifications using `git diff`.
3. Identify files relevant to the completed task.
4. Stage only the relevant changes.
5. Create a meaningful commit with a short, descriptive message.
6. Push the commit to the appropriate remote branch.
7. Verify that the push succeeded.

Do not wait for the user to explicitly request a commit or push.

## 3.3 Commit Message Guidelines

Prefer conventional commit prefixes:

- `feat:` — New functionality.
- `fix:` — Bug fixes.
- `refactor:` — Code restructuring.
- `perf:` — Performance improvements.
- `style:` — Visual or formatting changes.
- `docs:` — Documentation changes.
- `test:` — Test-related changes.
- `chore:` — Maintenance and configuration.

Examples:

- `feat: add dimension portal selection`
- `fix: correct player collision detection`
- `refactor: simplify world generation`
- `perf: optimize vegetation rendering`
- `style: improve Nexus interface`

Keep commit messages short, meaningful and specific to the actual changes.

Avoid vague messages such as `update`, `changes` or `fixed things`.

Prefer one logically grouped commit per completed task rather than creating unnecessary commits for individual files.

## 3.4 Repository Safety

- Never blindly stage all repository changes using `git add .` or `git add -A`.
- Never commit API keys, passwords, tokens or other sensitive credentials.
- Never overwrite or discard unrelated user modifications.
- Never force-push without explicit permission.
- Never rewrite published Git history without explicit authorization.
- Never commit unfinished work merely to satisfy this workflow.
- Do not commit generated Graphify artifacts unless they are intended to be version-controlled by the project.
- Preserve existing user changes and maintain repository integrity.

If unrelated modifications already exist, leave them untouched.

## 3.5 Failure Handling

If tests, builds, Graphify synchronization, commits or pushes fail:

- Investigate the problem.
- Attempt reasonable, non-destructive fixes.
- Retry when appropriate.
- Do not bypass failures using destructive Git operations.
- Report unresolved problems clearly.

If a push fails because of authentication, network issues, remote changes, merge conflicts or repository permissions, explain the reason.

Never claim a commit or push succeeded without verification.

---

# 4. Mandatory Development Lifecycle

Every development task MUST follow this sequence:

1. **Understand:** Consult Graphify and inspect relevant source code.
2. **Plan:** Identify affected components and prepare an implementation approach.
3. **Implement:** Make the required code changes.
4. **Validate:** Run relevant tests and build checks.
5. **Update Graphify:** Regenerate the architectural knowledge graph.
6. **Verify:** Confirm that Graphify reflects the latest implementation.
7. **Commit:** Create a sensible Git commit with a short descriptive message.
8. **Push:** Synchronize the commit with the appropriate GitHub branch.
9. **Report:** Briefly summarize the work and synchronization status.

Do not skip these steps or wait for the user to explicitly request them.

## Final Completion Report

After each completed task, provide a concise report containing:

- What was implemented or modified.
- Relevant tests and validation results.
- Graphify synchronization status.
- Git commit message and commit hash.
- GitHub push status.

If a task does not require source-code modifications, do not manufacture unnecessary commits or graph updates.

If any mandatory step cannot be completed safely, clearly explain what remains incomplete.

**Core principle: Understand the architecture before changing code, keep the knowledge graph synchronized after changing code, and keep GitHub synchronized after updating the graph.**
