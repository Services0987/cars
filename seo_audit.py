#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Comprehensive SEO Audit for BuyCar Edmonton
Validates all SEO implementations and provides a detailed report
"""

import os
import json
import re
import sys
from pathlib import Path

# Set console encoding to UTF-8 for Windows
if sys.platform == 'win32':
    import codecs
    sys.stdout = codecs.getwriter('utf-8')(sys.stdout.buffer, 'ignore')

class SEOAudit:
    def __init__(self, base_path):
        self.base_path = Path(base_path)
        self.issues = []
        self.warnings = []
        self.passed = []
        self.frontend_path = self.base_path / "frontend"

    def check_file_exists(self, filepath, description):
        """Check if a required file exists"""
        full_path = self.frontend_path / filepath
        if full_path.exists():
            self.passed.append(f"✅ {description}: Found at {filepath}")
            return True
        else:
            self.issues.append(f"❌ {description}: Missing - {filepath}")
            return False

    def check_file_content(self, filepath, patterns, description):
        """Check if file contains required patterns"""
        full_path = self.frontend_path / filepath
        if not full_path.exists():
            self.issues.append(f"❌ {description}: File not found - {filepath}")
            return False

        content = full_path.read_text(encoding='utf-8')
        all_found = True
        for pattern in patterns:
            if re.search(pattern, content, re.IGNORECASE | re.MULTILINE):
                self.passed.append(f"✅ {description}: Found '{pattern}' in {filepath}")
            else:
                self.issues.append(f"❌ {description}: Missing '{pattern}' in {filepath}")
                all_found = False
        return all_found

    def validate_html_structure(self):
        """Validate HTML meta tags and structure"""
        print("\n🔍 Validating HTML Structure...")

        html_file = self.frontend_path / "public" / "index.html"
        if not html_file.exists():
            self.issues.append("❌ HTML file not found")
            return

        content = html_file.read_text(encoding='utf-8')

        # Check essential meta tags
        meta_checks = [
            (r'<meta\s+name="description"', "Meta description"),
            (r'<meta\s+name="keywords"', "Meta keywords"),
            (r'<meta\s+name="viewport"', "Viewport meta"),
            (r'<meta\s+property="og:title"', "Open Graph title"),
            (r'<meta\s+property="og:description"', "Open Graph description"),
            (r'<meta\s+property="og:image"', "Open Graph image"),
            (r'<meta\s+property="twitter:card"', "Twitter Card"),
            (r'<link\s+rel="canonical"', "Canonical URL"),
            (r'<meta\s+name="robots"', "Robots meta"),
            (r'<script\s+type="application/ld\+json"', "Structured data (JSON-LD)"),
        ]

        for pattern, description in meta_checks:
            if re.search(pattern, content, re.IGNORECASE):
                self.passed.append(f"✅ {description} present")
            else:
                self.issues.append(f"❌ {description} missing")

        # Check for schema.org markup
        if '"@type": "AutoDealer"' in content or '"@type":"AutoDealer"' in content:
            self.passed.append("✅ AutoDealer schema markup present")
        else:
            self.issues.append("❌ AutoDealer schema markup missing")

        # Check title tag
        if re.search(r'<title>.*BuyCar.*</title>', content, re.IGNORECASE):
            self.passed.append("✅ Title tag optimized with BuyCar")
        else:
            self.issues.append("❌ Title tag not properly optimized")

    def validate_sitemap(self):
        """Validate XML sitemap"""
        print("\n🗺️  Validating Sitemap...")

        sitemap_path = "src/sitemap.xml"
        if self.check_file_exists(sitemap_path, "Sitemap"):
            content = (self.frontend_path / sitemap_path).read_text(encoding='utf-8')

            # Check sitemap structure
            if '<?xml version="1.0"' in content:
                self.passed.append("✅ Sitemap XML declaration present")
            else:
                self.issues.append("❌ Sitemap missing XML declaration")

            if '<urlset' in content and '</urlset>' in content:
                self.passed.append("✅ Sitemap has proper urlset tags")
            else:
                self.issues.append("❌ Sitemap missing urlset tags")

            # Count URLs
            url_count = content.count('<url>')
            if url_count > 0:
                self.passed.append(f"✅ Sitemap contains {url_count} URLs")
            else:
                self.issues.append("❌ Sitemap contains no URLs")

            # Check for important pages
            important_pages = ['/', '/inventory', '/vehicle/', '/test-drive']
            for page in important_pages:
                if f'<loc>https://buycar.com{page}</loc>' in content or f'<loc>https://buycar.com{page}/</loc>' in content:
                    self.passed.append(f"✅ Sitemap includes {page}")

    def validate_robots_txt(self):
        """Validate robots.txt"""
        print("\n🤖 Validating robots.txt...")

        robots_path = "public/robots.txt"
        if self.check_file_exists(robots_path, "robots.txt"):
            content = (self.frontend_path / robots_path).read_text(encoding='utf-8')

            if 'User-agent: *' in content:
                self.passed.append("✅ robots.txt allows all user agents")
            else:
                self.issues.append("❌ robots.txt missing User-agent directive")

            if 'Sitemap:' in content:
                self.passed.append("✅ robots.txt references sitemap")
            else:
                self.warnings.append("⚠️  robots.txt doesn't reference sitemap")

    def validate_manifest(self):
        """Validate PWA manifest"""
        print("\n📱 Validating PWA Manifest...")

        manifest_path = "public/manifest.json"
        if self.check_file_exists(manifest_path, "PWA Manifest"):
            try:
                content = json.loads((self.frontend_path / manifest_path).read_text(encoding='utf-8'))

                required_fields = ['name', 'short_name', 'start_url', 'display']
                for field in required_fields:
                    if field in content:
                        self.passed.append(f"✅ Manifest has {field}: {content[field]}")
                    else:
                        self.issues.append(f"❌ Manifest missing {field}")

                if 'icons' in content and len(content['icons']) > 0:
                    self.passed.append(f"✅ Manifest includes {len(content['icons'])} icon(s)")
                else:
                    self.warnings.append("⚠️  Manifest has no icons defined")
            except json.JSONDecodeError:
                self.issues.append("❌ Manifest is not valid JSON")

    def validate_performance_config(self):
        """Validate performance optimizations"""
        print("\n⚡ Validating Performance Config...")

        # Check craco config for optimizations
        craco_path = "craco.config.js"
        if self.check_file_exists(craco_path, "CRACO config"):
            content = (self.frontend_path / craco_path).read_text(encoding='utf-8')

            if 'splitChunks' in content:
                self.passed.append("✅ Code splitting configured")
            else:
                self.issues.append("❌ Code splitting not configured")

            if 'minimize' in content or 'minimizer' in content:
                self.passed.append("✅ Minification configured")
            else:
                self.issues.append("❌ Minification not configured")

            if 'runtimeChunk' in content:
                self.passed.append("✅ Runtime chunk configured")
            else:
                self.warnings.append("⚠️  Runtime chunk not explicitly configured")

    def validate_deployment_config(self):
        """Validate deployment configuration"""
        print("\n🚀 Validating Deployment Config...")

        workflow_path = ".github/workflows/deploy.yml"
        # Check from base path, not frontend path
        full_path = self.base_path / workflow_path
        if full_path.exists():
            self.passed.append(f"✅ GitHub Actions workflow: Found at {workflow_path}")
            content = full_path.read_text(encoding='utf-8')

            if 'peaceiris/actions-gh-pages' in content:
                self.passed.append("✅ GitHub Pages deployment configured")
            else:
                self.issues.append("❌ GitHub Pages deployment not configured")

            if 'yarn build' in content or 'npm run build' in content:
                self.passed.append("✅ Build step present in workflow")
            else:
                self.issues.append("❌ Build step missing in workflow")
        else:
            self.issues.append(f"❌ GitHub Actions workflow: Missing - {workflow_path}")

    def validate_image_optimization(self):
        """Check if images have lazy loading and proper alt tags"""
        print("\n🖼️  Validating Image Optimization...")

        vehicle_card_path = "src/components/VehicleCard.jsx"
        if self.check_file_exists(vehicle_card_path, "VehicleCard component"):
            content = (self.frontend_path / vehicle_card_path).read_text(encoding='utf-8')

            if 'loading="lazy"' in content:
                self.passed.append("✅ Lazy loading implemented")
            else:
                self.issues.append("❌ Lazy loading not implemented")

            if '<picture>' in content or '?format=webp' in content:
                self.passed.append("✅ WebP format support")
            else:
                self.warnings.append("⚠️  WebP format not explicitly implemented")

            if 'alt=' in content:
                self.passed.append("✅ Alt attributes present")
            else:
                self.issues.append("❌ Alt attributes missing")

    def generate_report(self):
        """Generate comprehensive SEO audit report"""
        print("\n" + "="*60)
        print("🔍 BUYCAR SEO AUDIT REPORT")
        print("="*60)

        print("\n✅ PASSED CHECKS:")
        for check in self.passed:
            print(f"  {check}")

        if self.warnings:
            print("\n⚠️  WARNINGS:")
            for warning in self.warnings:
                print(f"  {warning}")

        if self.issues:
            print("\n❌ ISSUES FOUND:")
            for issue in self.issues:
                print(f"  {issue}")

        print("\n" + "="*60)
        print("📊 SUMMARY")
        print("="*60)
        print(f"Total Checks: {len(self.passed) + len(self.warnings) + len(self.issues)}")
        print(f"Passed: {len(self.passed)}")
        print(f"Warnings: {len(self.warnings)}")
        print(f"Failed: {len(self.issues)}")

        if len(self.issues) == 0:
            print("\n🎉 EXCELLENT! All critical SEO checks passed.")
            print("Your site is ready for Google ranking domination!")
        else:
            print(f"\n⚠️  {len(self.issues)} issue(s) need attention before deployment.")

        print("\n" + "="*60)
        print("🚀 NEXT STEPS FOR GOOGLE RANKING SUCCESS")
        print("="*60)
        print("1. Submit sitemap to Google Search Console")
        print("2. Verify domain ownership in Google Search Console")
        print("3. Monitor Core Web Vitals in Google Search Console")
        print("4. Build quality backlinks from automotive sites")
        print("5. Create regular blog content about luxury cars")
        print("6. Optimize for local SEO (Edmonton area)")
        print("7. Encourage customer reviews on Google Business")
        print("8. Monitor rankings for target keywords")
        print("="*60)

def main():
    base_path = os.getcwd()
    auditor = SEOAudit(base_path)

    print("🚀 Starting Comprehensive SEO Audit for BuyCar Edmonton...")

    auditor.validate_html_structure()
    auditor.validate_sitemap()
    auditor.validate_robots_txt()
    auditor.validate_manifest()
    auditor.validate_performance_config()
    auditor.validate_deployment_config()
    auditor.validate_image_optimization()
    auditor.generate_report()

if __name__ == "__main__":
    main()