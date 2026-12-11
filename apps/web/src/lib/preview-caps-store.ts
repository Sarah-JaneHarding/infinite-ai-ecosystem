import type { BrainWriteStatus } from '@infinite-ai/brain';

export interface PreviewCapsRecord {
  candidateId: string;
  candidateStatus: BrainWriteStatus;
  ratifiedAt: string | null;
  ratifiedBy: string | null;
  constitutionRowId: string | null;
}

const previewCapsByDocId = new Map<string, PreviewCapsRecord>();

export function getPreviewCapsRecord(brainDocId: string): PreviewCapsRecord | undefined {
  return previewCapsByDocId.get(brainDocId);
}

export function ingestPreviewCapsRecord(brainDocId: string): {
  record: PreviewCapsRecord;
  alreadyExists: boolean;
} {
  const existing = previewCapsByDocId.get(brainDocId);
  if (existing) {
    return { record: existing, alreadyExists: true };
  }
  const record: PreviewCapsRecord = {
    candidateId: `preview-cand-${brainDocId}`,
    candidateStatus: 'AWAITING_RATIFICATION',
    ratifiedAt: null,
    ratifiedBy: null,
    constitutionRowId: null,
  };
  previewCapsByDocId.set(brainDocId, record);
  return { record, alreadyExists: false };
}

export function ratifyPreviewCapsRecord(
  brainDocId: string,
  actorId: string,
  now: Date,
): PreviewCapsRecord {
  const existing = previewCapsByDocId.get(brainDocId);
  if (!existing) {
    throw Object.assign(new Error('No ingested candidate found for this document.'), {
      httpStatus: 409,
    });
  }
  if (existing.candidateStatus !== 'AWAITING_RATIFICATION') {
    throw Object.assign(
      new Error(
        `Candidate is in status ${existing.candidateStatus}, expected AWAITING_RATIFICATION.`,
      ),
      { httpStatus: 409 },
    );
  }
  const updated: PreviewCapsRecord = {
    ...existing,
    candidateStatus: 'COMMITTED',
    ratifiedAt: now.toISOString(),
    ratifiedBy: actorId,
    constitutionRowId: `preview-l0-${brainDocId}`,
  };
  previewCapsByDocId.set(brainDocId, updated);
  return updated;
}
