#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const APP_DIR = join(__dirname, '../app');

const FORBIDDEN_PATTERNS = [
  /getServerSideProps/,
  /getStaticProps.*revalidate/,
  /export\s+const\s+dynamic\s*=\s*['"]force-dynamic['"]/,
  /from\s+['"]next\/headers['"]/,
  /cookies\s*\(/,
  /headers\s*\(/,
  /['"]server-only['"]/,
  /export\s+async\s+function\s+\w+\s*\([^)]*\)\s*\{[^}]*await/,  // Server actions
];

const errors = [];

function scanDirectory(dir) {
  const items = readdirSync(dir);
  
  for (const item of items) {
    const fullPath = join(dir, item);
    const stat = statSync(fullPath);
    
    if (stat.isDirectory()) {
      // Check for dynamic routes without generateStaticParams
      if (item.startsWith('[') && item.endsWith(']')) {
        const pageFile = join(fullPath, 'page.tsx');
        const layoutFile = join(fullPath, 'layout.tsx');
        
        try {
          let content = '';
          if (readFileSync(pageFile, 'utf8')) content = readFileSync(pageFile, 'utf8');
          else if (readFileSync(layoutFile, 'utf8')) content = readFileSync(layoutFile, 'utf8');
          
          if (!content.includes('generateStaticParams')) {
            errors.push(`❌ Dynamic route ${fullPath} missing generateStaticParams`);
          }
        } catch (e) {
          // File doesn't exist, skip
        }
      }
      
      scanDirectory(fullPath);
    } else if (item.endsWith('.tsx') || item.endsWith('.ts')) {
      try {
        const content = readFileSync(fullPath, 'utf8');
        
        for (const pattern of FORBIDDEN_PATTERNS) {
          if (pattern.test(content)) {
            errors.push(`❌ ${fullPath}: Contains forbidden pattern: ${pattern}`);
          }
        }
        
        // Check for API routes
        if (fullPath.includes('/api/') && item === 'route.ts') {
          errors.push(`❌ ${fullPath}: API routes not allowed in static export`);
        }
      } catch (e) {
        console.error(`Warning: Could not read ${fullPath}`);
      }
    }
  }
}

console.log('🔍 Checking static export compliance...\n');

scanDirectory(APP_DIR);

if (errors.length > 0) {
  console.error('❌ Static export validation failed:\n');
  errors.forEach(err => console.error(err));
  process.exit(1);
}

console.log('✅ Static export validation passed\n');

