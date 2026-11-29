FROM nginx:alpine

# Copy static site files into nginx web root
COPY . /usr/share/nginx/html/

# Expose the default HTTP port
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
