FROM php:8.4-fpm-alpine

# System deps + PHP extensions: pdo_pgsql (Postgres), redis (phpredis), gd + exif
# (spatie/image conversions for Media Library), opcache, pcntl (Horizon), zip/intl
# (composer & Laravel). The image-optimizer CLI binaries (jpegoptim/optipng/pngquant/
# gifsicle/cwebp) let Media Library losslessly optimize generated conversions.
RUN apk add --no-cache \
        postgresql-dev libpng-dev libjpeg-turbo-dev libwebp-dev freetype-dev \
        icu-dev libzip-dev linux-headers \
        jpegoptim optipng pngquant gifsicle libwebp-tools \
        $PHPIZE_DEPS \
    && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
    && docker-php-ext-install -j$(nproc) pdo_pgsql gd exif opcache pcntl intl zip \
    && pecl install redis \
    && docker-php-ext-enable redis \
    && apk del $PHPIZE_DEPS

COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

# Opcache tuned for dev-friendly defaults; production values documented in ARCHITECTURE.md
RUN { \
        echo 'opcache.enable=1'; \
        echo 'opcache.memory_consumption=128'; \
        echo 'opcache.max_accelerated_files=10000'; \
        echo 'opcache.validate_timestamps=1'; \
    } > /usr/local/etc/php/conf.d/opcache.ini \
    && { \
        echo 'upload_max_filesize=10M'; \
        echo 'post_max_size=12M'; \
        echo 'memory_limit=256M'; \
    } > /usr/local/etc/php/conf.d/app.ini

WORKDIR /var/www/html

# Run as the default www-data user that php-fpm expects
CMD ["php-fpm"]
