#!/bin/bash
set -e
cd /home/frappe
if [ -f frappe-bench/.ready ]; then cd frappe-bench && exec bench start; fi
rm -rf frappe-bench

bench init --skip-redis-config-generation frappe-bench --version version-16
cd frappe-bench
bench set-mariadb-host mariadb
bench set-redis-cache-host redis://redis:6379
bench set-redis-queue-host redis://redis:6379
bench set-redis-socketio-host redis://redis:6379
sed -i '/redis/d;/watch/d' Procfile

bench get-app telephony
bench get-app helpdesk --branch version-16

pin() {
  git -C apps/$1 fetch --depth 1 upstream $2
  git -C apps/$1 checkout $2
}
pin frappe 1e59ebb8121933131de8bea83d58e8e6c80ac43b
pin telephony ce3eed5283b4145c4d9fd9e79f3fc24aff0a5896
pin helpdesk 251c77ee432d943c5bba371a517c7b3c858e8346
bench setup requirements
bench build

bench new-site helpdesk.localhost --force --mariadb-root-password 123 --admin-password admin --mariadb-user-host-login-scope='%'
bench --site helpdesk.localhost install-app telephony
bench --site helpdesk.localhost install-app helpdesk
bench --site helpdesk.localhost set-config developer_mode 1
bench --site helpdesk.localhost set-config mute_emails 1

cp -r /workspace/campus_ext apps/
./env/bin/pip install -e apps/campus_ext
printf '\ncampus_ext\n' >> sites/apps.txt
bench --site helpdesk.localhost install-app campus_ext
bench --site helpdesk.localhost execute campus_ext.seed.run

bench use helpdesk.localhost
touch .ready
exec bench start