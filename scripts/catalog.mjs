import { readFileSync, readdirSync, statSync } from 'node:fs';

const required = ['banner', 'mobile', 'flat', 'back', 'detail'];
const optional = ['front', 'chest', 'fit', 'front-fit', 'chest-thumb', 'detail-thumb', 'fit-thumb', 'front-fit-thumb'];
const textFields = [
  'name', 'claim', 'slug', 'label', 'type', 'story', 'print', 'detailName', 'pageTitle',
  'bannerAlt', 'flatAlt', 'frontAlt', 'chestAlt', 'route', 'next',
];

function readProduct(number) {
  const dir = `products/${number}`;
  const file = `${dir}/product.json`;
  const fail = message => { throw new Error(`${file} — ${message}`); };
  let input;
  try {
    input = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch (error) {
    fail(error.message);
  }
  if (!input || Array.isArray(input) || typeof input !== 'object') fail('请填写 JSON 对象');
  for (const [key, value] of Object.entries(input)) {
    if (key === 'afterimage' && typeof value === 'boolean') continue;
    if (!textFields.includes(key) || typeof value !== 'string') fail(`请检查字段 ${key}`);
    input[key] = value.trim();
  }
  for (const key of ['name', 'claim']) {
    if (!input[key]) fail(`请填写 ${key}`);
  }

  // Only publish known photo slots. Leave source files and drafts outside the site.
  const images = {};
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const filename = entry.name;
    const key = filename.match(/^([a-z-]+)\.(webp|jpe?g|png)$/i)?.[1];
    if (!entry.isFile() || (!required.includes(key) && !optional.includes(key))) continue;
    if (images[key]) fail(`${key} 有多张同名图片，请只保留一张`);
    if (!statSync(`${dir}/${filename}`).size) fail(`${filename} 是空文件`);
    images[key] = `/${dir}/${filename}`;
  }
  for (const key of required) {
    if (!images[key]) fail(`缺少 ${key}.webp（也支持 JPG、JPEG 或 PNG）`);
  }
  if (!images.front) {
    images.front = '/images/htw-front.webp';
    if (!images.chest) {
      images.chest = '/images/htw-chest.webp';
      images['chest-thumb'] = '/images/htw-chest-thumb.webp';
    }
  }

  return {
    ...input, number, images,
    slug: input.slug || number,
    label: input.label || input.type || 'GRAPHIC TEE',
    type: input.type || 'GRAPHIC TEE',
    story: input.story || input.claim,
    detailName: input.detailName || input.name,
    pageTitle: input.pageTitle || `${input.name} — HackTheWhat`,
  };
}

export function readCatalog() {
  const numbers = readdirSync('products', { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !/^[._]/.test(entry.name))
    .map(entry => entry.name);
  if (!numbers.length) throw new Error('products 下没有可发布的单品');
  for (const number of numbers) {
    if (!/^(?:\d{3}|[1-9]\d{3,})$/.test(number) || number === '000') {
      throw new Error(`单品目录请使用 001、002 等编号，草稿请用 _ 开头。请检查 products/${number}`);
    }
  }
  const products = numbers.sort((a, b) => Number(b) - Number(a)).map(readProduct);
  const routes = new Map(['lookbook', 'collection', 'about', 'no-conference'].map(route => [route, '网站导航']));
  for (const product of products) {
    const file = `products/${product.number}/product.json`;
    for (const route of [product.slug, product.route].filter(Boolean)) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(route)) {
        throw new Error(`${file} — slug 或 route 无效 #${route}`);
      }
      if (routes.has(route)) throw new Error(`${file} 与 ${routes.get(route)} 的链接重复 #${route}`);
      routes.set(route, file);
    }
  }
  for (const [i, product] of products.entries()) {
    if (product.next && !products.some(item => item.slug === product.next)) {
      throw new Error(`products/${product.number}/product.json — 找不到 next 指向的单品 #${product.next}`);
    }
    if (!product.next && products.length > 1) product.next = products[(i + 1) % products.length].slug;
  }
  return products;
}
