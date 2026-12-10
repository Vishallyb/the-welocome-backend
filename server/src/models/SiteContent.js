import mongoose from 'mongoose';
import { SITE_CONTENT_DEFAULTS, sanitizeSiteContent } from '../../../shared/siteContent.js';

const siteContentSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'homepage', unique: true, index: true },
    content: {
      type: mongoose.Schema.Types.Mixed,
      default: () => JSON.parse(JSON.stringify(SITE_CONTENT_DEFAULTS)),
    },
  },
  { timestamps: true }
);

const SiteContent = mongoose.model('SiteContent', siteContentSchema);

export async function readSiteContent() {
  const saved = await SiteContent.findOne({ key: 'homepage' }).lean();
  return saved?.content
    ? sanitizeSiteContent(saved.content)
    : JSON.parse(JSON.stringify(SITE_CONTENT_DEFAULTS));
}

export default SiteContent;
