
export const cld = (url, width = 600) => {
    if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
    return url.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`);
};

const getProductImg = (p) => {
    const raw = Array.isArray(p?.images) ? p.images[0] : (p?.images || p?.image || p?.thumbnail || '');
    return raw ? imgUrl(raw) : '';
};

