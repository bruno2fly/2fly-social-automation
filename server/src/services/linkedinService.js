export class LinkedInService {
  async queueCompliantMessage({ prospect, message }) {
    return {
      mode: 'compliance_queue',
      providerMessageId: `li_queue_${prospect.id}_${Date.now()}`,
      message,
      note: 'Queued for approved LinkedIn API/partner or manual send. No scraping or browser automation used.'
    };
  }

  scoreProspect(prospect) {
    let score = 35;
    const title = `${prospect.title || ''} ${prospect.role_category || ''}`.toLowerCase();
    if (title.includes('owner') || title.includes('founder') || title.includes('ceo')) score += 25;
    if (title.includes('marketing') || title.includes('operations')) score += 15;
    if (['contractors', 'enterprise', 'construction'].includes((prospect.industry || '').toLowerCase())) score += 15;
    if (prospect.linkedin_url) score += 5;
    if (prospect.email) score += 5;
    return Math.min(score, 100);
  }
}

export const linkedinService = new LinkedInService();
