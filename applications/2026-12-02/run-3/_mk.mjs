import fs from 'fs';
const base = JSON.parse(fs.readFileSync('cv/base.en.json', 'utf8'));
const defs = {
  '20261202-work-in-startups-php-senior-fullstack-php-vue-dev': {
    title: 'Senior Fullstack Developer (PHP · Laravel · Yii2 · Vue.js · AI agents)',
    summary: 'Senior Fullstack Developer with 12 years of experience: PHP (Laravel, Yii2) since 2014 and Vue.js for 4-5 years. Built web platforms, CRMs, admin panels and REST APIs for B2B products. Recently built forex and prop-trading CRM systems used by dozens of brokers, with payment, KYC and third-party integrations. Works with AI agents and AI-assisted development (Cursor, Claude) every day. Also strong in Node.js, TypeScript, Angular and React. Currently learning Go.',
    skills: [
      ['Backend', ['PHP', 'PHP 8', 'Laravel', 'Yii2', 'REST API design', 'Symfony', 'Node.js', 'NestJS', 'Express', 'Swagger']],
      ['Frontend', ['Vue.js', 'Vue 3', 'TypeScript', 'JavaScript', 'React', 'Angular', 'Next.js']],
      ['AI', ['AI agents', 'Agentic AI systems', 'AI-assisted development (Cursor, Claude)']],
      ['Data & Infra', ['MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'SQL', 'Docker', 'Linux (CentOS)', 'Nginx', 'AWS', 'GitLab CI', 'CI/CD', 'RabbitMQ', 'Kafka']],
      ['Tools & Practices', ['Git', 'PHPUnit', 'Code review', 'Mentoring', 'Jira', 'Postman', 'Go (learning)']]
    ]
  },
  '20261202-php-symfony-fintech-senior-lead-php-symfony': {
    title: 'Senior PHP Developer (Symfony · Laravel · Fintech · Payments)',
    summary: 'Senior PHP Developer with 12 years of experience building high-load web platforms and APIs. Works with PHP 8, Laravel and Yii2, knows Symfony and Doctrine. Recently built forex and prop-trading CRM systems used by dozens of brokers: payments, withdrawals, bonus systems, KYC and third-party integrations. Works with PostgreSQL, Redis, queues (RabbitMQ, Kafka), microservices and REST APIs. Uses Claude and AI agents in daily development. Also strong in Node.js and TypeScript.',
    skills: [
      ['Backend', ['PHP', 'PHP 8', 'Symfony', 'Doctrine', 'Laravel', 'Yii2', 'REST API design', 'Microservices', 'Node.js', 'NestJS', 'Swagger']],
      ['Data & Infra', ['PostgreSQL', 'Redis', 'MySQL', 'MongoDB', 'SQL', 'RabbitMQ', 'Kafka', 'Message queues', 'Docker', 'Kubernetes', 'Linux (CentOS)', 'Nginx', 'AWS', 'GitLab CI', 'CI/CD']],
      ['Domain', ['Payments', 'Fintech', 'KYC (SumSub)', 'Forex / trading CRM']],
      ['AI', ['Claude', 'AI agents', 'Agentic AI systems', 'AI-assisted development (Cursor, Claude)']],
      ['Tools & Practices', ['Git', 'PHPUnit', 'DDD', 'SOLID', 'Code review', 'Mentoring', 'TypeScript', 'Go (learning)']]
    ]
  },
  '20261202-wiserbrand-senior-software-engineer-nod': {
    title: 'Senior Software Engineer (Node.js · TypeScript · AWS)',
    summary: 'Senior Software Engineer with 12 years of experience and about 7 years of Node.js (NestJS, Express) and TypeScript. Builds scalable backend services and REST APIs, event-driven integrations and queues (RabbitMQ, Kafka, Bull). Recently built forex and prop-trading CRM platforms used by dozens of brokers on Node.js / NestJS. Works with AWS, Docker, Kubernetes, GitLab CI and GitHub Actions CI/CD pipelines, Terraform, monitoring with Grafana. Works in Agile teams and uses AI tools (Cursor, Claude) for coding, debugging and tests every day.',
    skills: [
      ['Backend', ['Node.js', 'TypeScript', 'JavaScript', 'NestJS', 'Express', 'REST API design', 'Event-driven architecture', 'Distributed systems', 'Microservices', 'Swagger', 'PHP', 'Laravel']],
      ['Cloud & Infra', ['AWS', 'Docker', 'Kubernetes', 'CI/CD', 'GitLab CI', 'GitHub Actions', 'Terraform', 'Infrastructure as Code', 'Linux (CentOS)', 'Nginx', 'Grafana', 'Sentry']],
      ['Data & Messaging', ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'RabbitMQ', 'Kafka', 'SQL']],
      ['Tools & Practices', ['Agile / Scrum', 'Git', 'Code review', 'Mentoring', 'AI-assisted development (Cursor, Claude)', 'Jira', 'Postman']],
      ['Frontend', ['Angular', 'React', 'Vue.js', 'Next.js']]
    ]
  }
};
for (const [id, d] of Object.entries(defs)) {
  const cv = JSON.parse(JSON.stringify(base));
  cv.title = d.title;
  cv.summary = d.summary;
  cv.skills = d.skills.map(([group, items]) => ({ group, items }));
  cv.experience = cv.experience.filter(e => !['Freelance', 'Academy of Development', 'Tymlez', 'HotelInstinct'].includes(e.company));
  for (const e of cv.experience) {
    if (e.company === 'Cryptorobotics') e.bullets = e.bullets.slice(0, 2);
    if (e.company === 'Kenmore Design') e.bullets = e.bullets.slice(0, 6);
    if (e.company === 'BibeCoffee') e.bullets = e.bullets.slice(0, 1);
  }
  fs.writeFileSync(`applications/2026-12-02/run-3/${id}/cv.json`, JSON.stringify(cv, null, 2));
}
