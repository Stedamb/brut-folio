import * as migration_20261109_175559_initial from './20261109_175559_initial';
import * as migration_20261109_180220_content_model from './20261109_180220_content_model';
import * as migration_20261109_193808_demo_guard from './20261109_193808_demo_guard';
import * as migration_20261109_201109_mcp from './20261109_201109_mcp';
import * as migration_20261109_201929_forms from './20261109_201929_forms';
import * as migration_20261109_224355_mcp_media_from_admin from './20261109_224355_mcp_media_from_admin';
import * as migration_20261211_110315_photo_series_dates from './20261211_110315_photo_series_dates';
import * as migration_20261211_111108_archive_collections from './20261211_111108_archive_collections';

export const migrations = [
  {
    up: migration_20261109_175559_initial.up,
    down: migration_20261109_175559_initial.down,
    name: '20261109_175559_initial',
  },
  {
    up: migration_20261109_180220_content_model.up,
    down: migration_20261109_180220_content_model.down,
    name: '20261109_180220_content_model',
  },
  {
    up: migration_20261109_193808_demo_guard.up,
    down: migration_20261109_193808_demo_guard.down,
    name: '20261109_193808_demo_guard',
  },
  {
    up: migration_20261109_201109_mcp.up,
    down: migration_20261109_201109_mcp.down,
    name: '20261109_201109_mcp',
  },
  {
    up: migration_20261109_201929_forms.up,
    down: migration_20261109_201929_forms.down,
    name: '20261109_201929_forms',
  },
  {
    up: migration_20261109_224355_mcp_media_from_admin.up,
    down: migration_20261109_224355_mcp_media_from_admin.down,
    name: '20261109_224355_mcp_media_from_admin',
  },
  {
    up: migration_20261211_110315_photo_series_dates.up,
    down: migration_20261211_110315_photo_series_dates.down,
    name: '20261211_110315_photo_series_dates',
  },
  {
    up: migration_20261211_111108_archive_collections.up,
    down: migration_20261211_111108_archive_collections.down,
    name: '20261211_111108_archive_collections'
  },
];
