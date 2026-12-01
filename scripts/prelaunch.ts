import { createRequire } from 'node:module';
import { createClient, type SanityDocument } from '@sanity/client';
import { createSchema } from 'sanity';
import { getCliClient } from 'sanity/cli';
import { validateDocument } from '@sanity/validation';
import { schemaTypes } from '../sanity/schema';
import {
  buildSeedDocuments,
  seedReferenceFields,
  type Category,
  type SeedImage,
} from './prelaunch-data';
import { TEST_DOCUMENT_PREFIX, isTestDocument } from '../lib/prelaunch';

// Works in both tsx and Sanity CLI's ESM runner; @next/env is CommonJS.
createRequire(`${process.cwd()}/package.json`)('@next/env').loadEnvConfig(process.cwd());

async function main() {
  const args = process.argv.slice(2);
  const known = new Set([
    '--write',
    '--allow-production',
    '--cleanup',
    '--dataset',
    '--dry-run',
    '--cli-token',
  ]);
  let dataset = process.env.NEXT_PUBLIC_SANITY_DATASET;
  for (let i = 0; i < args.length; i++) {
    if (!known.has(args[i])) throw new Error(`Unknown argument: ${args[i]}`);
    if (args[i] === '--dataset') {
      dataset = args[++i];
      if (!dataset || dataset.startsWith('--')) throw new Error('--dataset requires a name.');
    }
  }
  const write = args.includes('--write');
  const cleanup = args.includes('--cleanup');
  if (write && args.includes('--dry-run'))
    throw new Error('Choose --write or --dry-run, not both.');
  if (!dataset || !process.env.NEXT_PUBLIC_SANITY_PROJECT_ID)
    throw new Error('Configure Sanity project and dataset.');
  if (write && dataset === 'production' && !args.includes('--allow-production')) {
    throw new Error(
      'Production writes require the explicit --write --allow-production command. Run a dry-run first.',
    );
  }
  const cliToken = args.includes('--cli-token')
    ? getCliClient({ apiVersion: '2026-09-01' }).config().token
    : undefined;
  if (args.includes('--cli-token') && !cliToken)
    throw new Error('Run through sanity exec --with-user-token to use --cli-token.');
  if (write && !cliToken && !process.env.SANITY_API_WRITE_TOKEN)
    throw new Error('SANITY_API_WRITE_TOKEN is required for writes.');
  if (
    write &&
    !cleanup &&
    (process.env.COMING_SOON_ENABLED !== 'true' ||
      !process.env.COMING_SOON_PASSWORD ||
      (process.env.COMING_SOON_SESSION_SECRET?.length || 0) < 32)
  ) {
    throw new Error(
      'Seeding requires the configured password gate. Cleanup remains available after launch.',
    );
  }
  const client = createClient({
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
    dataset,
    apiVersion: '2026-09-01',
    useCdn: false,
    perspective: 'raw',
    token:
      cliToken ||
      (write
        ? process.env.SANITY_API_WRITE_TOKEN
        : process.env.SANITY_API_READ_TOKEN || process.env.SANITY_API_WRITE_TOKEN),
  });
  const prefixQuery = 'string::startsWith(_id, $prefix) || string::startsWith(_id, $draftPrefix)';
  const prefixParams = {
    prefix: TEST_DOCUMENT_PREFIX,
    draftPrefix: `drafts.${TEST_DOCUMENT_PREFIX}`,
  };
  const existing = await client.fetch<SanityDocument[]>(`*[${prefixQuery}]`, prefixParams);
  const allowedTypes = new Set([
    'review',
    'find',
    'look',
    'blogPost',
    'brand',
    'blogCategory',
    'author',
  ]);
  for (const d of existing) {
    const label = d._type === 'author' ? d.name : d.title;
    if (
      !isTestDocument(d) ||
      !allowedTypes.has(d._type) ||
      typeof label !== 'string' ||
      !label.startsWith('[TEST]')
    ) {
      throw new Error(`Reserved-prefix collision: ${d._id}. Refusing to write or clean up.`);
    }
  }
  console.log(
    JSON.stringify({
      mode: cleanup ? 'cleanup' : 'seed',
      dryRun: !write,
      project: client.config().projectId,
      dataset,
      prefix: TEST_DOCUMENT_PREFIX,
    }),
  );
  if (cleanup) {
    const ids = existing.map((d) => d._id);
    const inbound = ids.length
      ? await client.fetch<string[]>(`*[!(${prefixQuery}) && references($ids)]._id`, {
          ...prefixParams,
          ids,
        })
      : [];
    if (inbound.length)
      throw new Error(
        `Genuine documents reference test content: ${inbound.join(', ')}. Remove those references manually before cleanup.`,
      );
    console.log(JSON.stringify({ deleteOnly: ids, count: ids.length }));
    if (write && ids.length) {
      // Detach only fixture-to-fixture references first. Sanity's reference index
      // can reject dependent deletes even when they share one transaction.
      const seededIds = new Set(ids);
      let detach = client.transaction();
      let patches = 0;
      for (const d of existing) {
        const fields = seedReferenceFields(d, seededIds);
        if (fields.length) {
          detach = detach.patch(d._id, (p) => p.ifRevisionId(d._rev).unset(fields));
          patches++;
        }
      }
      if (patches) await detach.commit();
      const detached = await client.fetch<SanityDocument[]>('*[_id in $ids]', { ids });
      let transaction = client.transaction();
      for (const d of detached)
        transaction = transaction
          .patch(d._id, (p) => p.ifRevisionId(d._rev).set({ _type: d._type }))
          .delete(d._id);
      await transaction.commit();
      console.log(
        `Removed ${ids.length} seeded documents. Assets and genuine documents were untouched.`,
      );
    }
    return;
  }
  const [categories, imageSources, allIds] = await Promise.all([
    client.fetch<Category[]>(
      '*[_type == "clothingCategory" && !(_id in path("drafts.**")) && defined(slug.current)] | order(slug.current asc){_id,title,slug}',
    ),
    client.fetch<SeedImage[]>(
      '*[_type == "look" && !(_id in path("drafts.**")) && !string::startsWith(_id, $prefix) && defined(publishedAt) && publishedAt <= now() && defined(coverImage.image.asset._ref) && coverImage.sourceKind in ["licensed","original","aiGenerated"]].coverImage{image,alt,sourceKind}',
      { prefix: TEST_DOCUMENT_PREFIX },
    ),
    client.fetch<string[]>('*[]._id'),
  ]);
  const docs = buildSeedDocuments(categories, imageSources);
  const ids = new Set([...allIds, ...docs.map((d) => d._id)]);
  const schema = createSchema({ name: 'prelaunch-validation', types: schemaTypes });
  const warnings: Record<string, number> = {};
  for (let offset = 0; offset < docs.length; offset += 8) {
    await Promise.all(
      docs.slice(offset, offset + 8).map(async (doc) => {
        const result = await validateDocument({
          document: {
            ...doc,
            _createdAt: '2026-01-01T00:00:00Z',
            _updatedAt: '2026-01-01T00:00:00Z',
            _rev: 'prelaunch-validation',
          } as SanityDocument,
          schema,
          client,
          getDocumentExists: async ({ id }) => ids.has(id),
        });
        if (result.status === 'notEvaluated') throw new Error(`Validation incomplete: ${doc._id}`);
        const errors = result.markers.filter((m) => m.level === 'error');
        for (const marker of result.markers.filter((m) => m.level === 'warning')) {
          const key = `${marker.path.join('.')}: ${marker.message}`;
          warnings[key] = (warnings[key] || 0) + 1;
        }
        if (errors.length)
          throw new Error(
            `${doc._id}: ${JSON.stringify(errors.map((m) => ({ path: m.path, message: m.message })))}`,
          );
      }),
    );
  }
  const counts = docs.reduce<Record<string, number>>(
    (acc, d) => ({ ...acc, [d._type]: (acc[d._type] || 0) + 1 }),
    {},
  );
  const existingIds = new Set(existing.map((d) => d._id));
  console.log(
    JSON.stringify({
      categories: categories.map((c) => c.slug.current),
      counts,
      total: docs.length,
      alreadySeeded: docs.filter((d) => existingIds.has(d._id)).length,
      create: docs.filter((d) => !existingIds.has(d._id)).map((d) => d._id),
      reusedImages: imageSources.length,
      validation: 'passed',
      warnings,
      gaps: [
        'No overall star-rating schema',
        'No verified product photos: Find image fallback retained',
        'Methodology confirmation is not fabricated',
        'Affiliate links and live outbound shopping are disabled for test Finds',
        'Singletons are never changed; homepage video and lead modal retain their existing settings',
      ],
    }),
  );
  if (write) {
    const transaction = docs.reduce((tx, doc) => tx.createIfNotExists(doc), client.transaction());
    await transaction.commit();
    console.log(
      `Seed complete: ${docs.length} planned documents. Existing documents were never overwritten.`,
    );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Pre-launch operation failed.');
  process.exitCode = 1;
});
