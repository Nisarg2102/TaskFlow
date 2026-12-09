import { Module } from '@nestjs/common';
import { EmployeesController } from './employees.controller';
import { EmployeesPolicy } from './employees.policy';
import { EmployeesRepository } from './employees.repository';
import { EmployeesService } from './employees.service';

@Module({
  controllers: [EmployeesController],
  providers: [EmployeesPolicy, EmployeesRepository, EmployeesService],
  exports: [EmployeesPolicy, EmployeesRepository, EmployeesService],
})
export class EmployeesModule {}
