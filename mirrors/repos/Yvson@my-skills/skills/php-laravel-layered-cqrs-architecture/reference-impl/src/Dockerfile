FROM php:8.3-fpm-alpine AS base
WORKDIR /var/www/html
RUN apk add --no-cache postgresql-dev \
    && docker-php-ext-install pdo_pgsql
COPY composer.json composer.lock* ./
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
RUN composer install --no-dev --optimize-autoloader --no-interaction
COPY . .
RUN chown -R www-data:www-data storage bootstrap/cache
USER www-data
EXPOSE 9000
CMD ["php-fpm"]
