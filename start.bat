@echo off
setlocal enabledelayedexpansion
set "ROOT=%~dp0"
set "ROOT=%ROOT:~0,-1%"

(
echo [client]
echo host = 127.0.0.1
echo port = 3306
echo user = site
echo password = 12345
echo.
echo [mysql]
echo no-beep
echo default-character-set = utf8mb4
echo.
echo [mysqld]
echo basedir = "%ROOT%\modules\MySQL-8.4"
echo bind_address = 127.0.0.1
echo character_set_server = utf8mb4
echo collation_server = utf8mb4_0900_ai_ci
echo datadir = "%ROOT%\data\MySQL-8.4\default"
echo default_storage_engine = InnoDB
echo explicit_defaults_for_timestamp = 1
echo lower_case_table_names = 2
echo port = 3306
echo plugin_dir = "%ROOT%\modules\MySQL-8.4\lib\plugin"
echo skip-log-bin
echo mysql_native_password = 1
echo.
echo [mysqladmin]
echo no-beep
echo default-character-set = utf8mb4
echo.
echo [mysqlcheck]
echo default-character-set = utf8mb4
echo.
echo [mysqldump]
echo quick
echo quote_names
echo.
echo [mysqlimport]
echo default-character-set = utf8mb4
echo.
echo [mysqlshow]
echo default-character-set = utf8mb4
) > "%ROOT%\temp_my.ini"

start "" /B "%ROOT%\modules\MySQL-8.4\bin\mysqld.exe" --defaults-file="%ROOT%\temp_my.ini"
timeout /t 5

start http://127.0.0.1:8000/1page.html
"%ROOT%\modules\PHP-8.2\php.exe" -n -d extension_dir="%ROOT%\modules\PHP-8.2\ext" -d extension=pdo_mysql -d extension=mysqli -S 127.0.0.1:8000 2>nul