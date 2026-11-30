import { Request, Response, NextFunction } from 'express';

export function auditLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const { method, originalUrl } = req;
  const ip = req.ip || req.socket.remoteAddress;

  // Mask sensitive transcripts or PII before logging to console
  const safeBody = { ...req.body };
  if (safeBody.transcript) {
    safeBody.transcript = '[TRANSCRIPT_MASKED_DPDP]';
  }
  if (safeBody.rawTranscript) {
    safeBody.rawTranscript = '[TRANSCRIPT_MASKED_DPDP]';
  }
  if (safeBody.otp) {
    safeBody.otp = '******';
  }

  res.on('finish', () => {
    const duration = Date.now() - start;
    const statusCode = res.statusCode;
    // Log structured event without sensitive audio transcripts
    console.log(`[HTTP] ${method} ${originalUrl} ${statusCode} - ${duration}ms (IP: ${ip})`);
  });

  next();
}
