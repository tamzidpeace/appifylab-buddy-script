<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('counters:reconcile')->dailyAt('04:00');
